/* Web build: the API is on the same domain, so apiBase stays empty (relative /api/... URLs).
 * The Android app ignores this and uses the server URL compiled into the APK (NUMA_API_BASE). */
window.NUMA_CONFIG = { apiBase: '' };
