package uk.numa.myworld;

import android.annotation.SuppressLint;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewFeature;

import java.io.OutputStream;
import java.util.ArrayList;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * NUMA UK – My World Teen Edition.
 * Hosts the existing NUMA UI (bundled in assets/www, works offline) in a locked-down WebView.
 * The page is served from https://appassets.androidplatform.net so it gets a secure origin,
 * persistent localStorage and can call the NUMA cloud backend over HTTPS.
 */
public class MainActivity extends ComponentActivity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/www/index.html";

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private byte[] pendingSave;
    private ActivityResultLauncher<Intent> fileChooser;
    private ActivityResultLauncher<Intent> createDocument;
    private TextToSpeech tts;
    private boolean ttsReady;
    private String pendingSpeech, pendingLang;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0d1422"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0d1422"));
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        // Keep content clear of the status bar, navigation bar and keyboard.
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        registerLaunchers();
        configureWebView();

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                web.evaluateJavascript("(window.numaBack && window.numaBack()) ? '1' : '0'", value -> {
                    if (!"\"1\"".equals(value)) {
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                        setEnabled(true);
                    }
                });
            }
        });

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(START_URL);
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void configureWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // localStorage = offline diary, progress, saved papers
        s.setAllowFileAccess(false);           // no file:// access
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.SAFE_BROWSING_ENABLE)) {
            WebSettingsCompat.setSafeBrowsingEnabled(s, true);
        }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(APP_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (APP_HOST.equals(u.getHost())) return false;
                // Any other link (e.g. a help website) opens in the phone's browser, never inside the app.
                if ("https".equals(u.getScheme()) || "tel".equals(u.getScheme()) || "mailto".equals(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // The web engine crashed or was killed for memory: rebuild the screen instead of closing.
                recreate();
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                try {
                    Intent i = params.createIntent();
                    i.setType("*/*");
                    fileChooser.launch(i);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }

            // App-styled dialogs instead of "The page at https://appassets... says:"
            @Override
            public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle(R.string.app_name).setMessage(message)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle(R.string.app_name).setMessage(message)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
                        .setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, JsPromptResult result) {
                final EditText input = new EditText(MainActivity.this);
                if (defaultValue != null) input.setText(defaultValue);
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle(R.string.app_name).setMessage(message).setView(input)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm(input.getText().toString()))
                        .setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel())
                        .setOnCancelListener(d -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                if (BuildConfig.DEBUG) Log.i("NumaWeb", m.messageLevel() + " " + m.message() + " @" + m.lineNumber());
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "NumaAndroid");
    }

    private ActivityResultLauncher<Intent> speechLauncher;

    /** Malayalam / English voice typing through the phone's own speech service (Web Speech does not work in WebView). */
    private void startSpeechNow(String lang) {
        runOnUiThread(() -> {
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            String l = lang == null || lang.isEmpty() ? "ml-IN" : lang;
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, l);
            i.putExtra("android.speech.extra.EXTRA_ADDITIONAL_LANGUAGES", new String[]{l});
            i.putExtra(RecognizerIntent.EXTRA_PROMPT, l.startsWith("ml") ? "പറയൂ…" : "Speak now…");
            try { speechLauncher.launch(i); } catch (ActivityNotFoundException e) { jsSpeech("onError", "unavailable"); }
        });
    }

    private void jsSpeech(String fn, String value) {
        runOnUiThread(() -> web.evaluateJavascript("window.NumaSpeech&&NumaSpeech." + fn + "(" + JSONObject.quote(value) + ")", null));
    }

    private void registerLaunchers() {
        speechLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            ArrayList<String> r = result.getData() != null ? result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
            if (result.getResultCode() == RESULT_OK && r != null && !r.isEmpty()) jsSpeech("onResult", r.get(0));
            else jsSpeech("onError", "cancel");
        });
        fileChooser = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (fileCallback != null) {
                fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result.getResultCode(), result.getData()));
                fileCallback = null;
            }
        });
        createDocument = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            Uri uri = result.getData() != null ? result.getData().getData() : null;
            if (result.getResultCode() != RESULT_OK || uri == null || pendingSave == null) { pendingSave = null; return; }
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                if (out == null) throw new IllegalStateException("no stream");
                out.write(pendingSave);
                Toast.makeText(this, R.string.saved_ok, Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, R.string.saved_fail, Toast.LENGTH_LONG).show();
            } finally {
                pendingSave = null;
            }
        });
    }

    private void askWhereToSave(String name, String mime, byte[] bytes) {
        runOnUiThread(() -> {
            pendingSave = bytes;
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime.split(";")[0]);
            i.putExtra(Intent.EXTRA_TITLE, name);
            try { createDocument.launch(i); } catch (ActivityNotFoundException e) {
                pendingSave = null;
                Toast.makeText(this, R.string.saved_fail, Toast.LENGTH_LONG).show();
            }
        });
    }

    /** Read text aloud with the phone's own text-to-speech engine (Web Speech is not available in WebView). */
    private void speakNow(String text, String lang) {
        runOnUiThread(() -> {
            if (tts == null) {
                pendingSpeech = text; pendingLang = lang;
                tts = new TextToSpeech(this, status -> {
                    ttsReady = status == TextToSpeech.SUCCESS;
                    if (!ttsReady) { Toast.makeText(this, R.string.tts_missing, Toast.LENGTH_LONG).show(); return; }
                    if (pendingSpeech != null) { speakNow(pendingSpeech, pendingLang); pendingSpeech = null; }
                });
                return;
            }
            if (!ttsReady) { pendingSpeech = text; pendingLang = lang; return; }
            Locale want = Locale.forLanguageTag(lang == null || lang.isEmpty() ? "en-IN" : lang);
            int ok = tts.setLanguage(want);
            if (ok == TextToSpeech.LANG_MISSING_DATA || ok == TextToSpeech.LANG_NOT_SUPPORTED) {
                if ("ml".equals(want.getLanguage())) Toast.makeText(this, R.string.tts_no_malayalam, Toast.LENGTH_LONG).show();
                tts.setLanguage(new Locale("en", "IN"));
            }
            tts.stop();
            int max = Math.min(3500, TextToSpeech.getMaxSpeechInputLength() - 100);
            String rest = text;
            int n = 0;
            while (!rest.isEmpty()) {
                int cut = rest.length() <= max ? rest.length() : Math.max(rest.lastIndexOf(". ", max), rest.lastIndexOf(' ', max));
                if (cut <= 0) cut = Math.min(max, rest.length());
                tts.speak(rest.substring(0, cut), n == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, null, "numa-" + (n++));
                rest = rest.substring(cut).trim();
            }
        });
    }

    /** Small, read-mostly bridge used by numa-cloud.js and numa-games.js. */
    private class Bridge {
        @JavascriptInterface public String getApiBase() { return BuildConfig.NUMA_API_BASE; }
        @JavascriptInterface public String getAppVersion() { return BuildConfig.VERSION_NAME; }
        @JavascriptInterface public int getVersionCode() { return BuildConfig.VERSION_CODE; }

        @JavascriptInterface
        public void startSpeech(String lang) { startSpeechNow(lang); }

        /** Opens an update download in the phone's browser – only our own GitHub releases are allowed. */
        @JavascriptInterface
        public void openUrl(String url) {
            if (url == null || !url.startsWith("https://github.com/fasalkizhisseri/numa-uk/")) return;
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
                catch (ActivityNotFoundException e) { Toast.makeText(MainActivity.this, url, Toast.LENGTH_LONG).show(); }
            });
        }

        @JavascriptInterface
        public void speak(String text, String lang) {
            if (text == null || text.trim().isEmpty() || text.length() > 50_000) return;
            speakNow(text, lang);
        }

        @JavascriptInterface
        public void stopSpeaking() { runOnUiThread(() -> { if (tts != null) tts.stop(); }); }

        @JavascriptInterface
        public void saveFile(String name, String mime, String text) {
            if (text == null || text.length() > 20_000_000) return;
            askWhereToSave(safe(name), mime, text.getBytes(StandardCharsets.UTF_8));
        }

        @JavascriptInterface
        public void saveImage(String name, String base64Png) {
            if (base64Png == null || base64Png.length() > 30_000_000) return;
            try { askWhereToSave(safe(name), "image/png", Base64.decode(base64Png, Base64.DEFAULT)); } catch (IllegalArgumentException ignored) { }
        }

        private String safe(String n) {
            String s = n == null ? "numa-file" : n.replaceAll("[^A-Za-z0-9._ -]", "_");
            return s.length() > 80 ? s.substring(0, 80) : s;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); if (tts != null) tts.stop(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.shutdown(); tts = null; }
        if (web != null) { web.setVisibility(View.GONE); web.destroy(); }
        super.onDestroy();
    }
}
