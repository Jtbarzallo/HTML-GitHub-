package ec.jat.fingerstyle

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ContentUris
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Base64
import android.view.WindowManager
import android.webkit.*
import java.io.File
import java.io.FileOutputStream

/** Muestra la aplicación (carpeta web) y le presta lo que un navegador no da: el separador, la copia en Descargas y recibir canciones de otras apps. */
class MainActivity : Activity() {
    private lateinit var w: WebView
    private var elegir: ValueCallback<Array<Uri>>? = null
    private var micro: PermissionRequest? = null
    private val recibidos by lazy { File(cacheDir, "recibidos").apply { mkdirs() } }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b); w = WebView(this); setContentView(w); w.setBackgroundColor(0xFF0C1116.toInt())
        if (BuildConfig.PRUEBA) WebView.setWebContentsDebuggingEnabled(true)
        w.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        w.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; allowFileAccess = false; allowContentAccess = false; textZoom = textZoom.coerceIn(100, 115) }
        w.addJavascriptInterface(Puente(), "JAT")
        w.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = if (r.url.host == CASA) servir(r.url.path.orEmpty().trimStart('/')) else super.shouldInterceptRequest(v, r)
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean { if (r.url.host == CASA) return false; try { startActivity(Intent(Intent.ACTION_VIEW, r.url)) } catch (e: Exception) {}; return true }
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }
        }
        w.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, c: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                elegir?.onReceiveValue(null); elegir = c
                val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                return try { startActivityForResult(i, 1); true } catch (e: Exception) { elegir = null; false }
            }
            // el micrófono, para oír la guitarra de verdad: Android pregunta la primera vez
            override fun onPermissionRequest(p: PermissionRequest) {
                if (p.origin.host != CASA || PermissionRequest.RESOURCE_AUDIO_CAPTURE !in p.resources) { p.deny(); return }
                if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED) p.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                else { micro?.deny(); micro = p; requestPermissions(arrayOf(android.Manifest.permission.RECORD_AUDIO), 4) }
            }
        }
        if (b == null) recibir(intent)
        w.loadUrl("https://$CASA/index.html"); Actualizador.buscar(this, true)
    }
    override fun onResume() { super.onResume(); w.evaluateJavascript("window.JATvuelve&&JATvuelve()", null) }
    override fun onStart() { super.onStart(); Taller.seguir(this) }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); recibir(i) }
    override fun onActivityResult(q: Int, r: Int, d: Intent?) {
        val l = d?.clipData?.let { c -> (0 until c.itemCount).map { c.getItemAt(it).uri } } ?: listOfNotNull(d?.data)
        elegir?.onReceiveValue(if (r == RESULT_OK && l.isNotEmpty()) l.toTypedArray() else null); elegir = null
    }
    @Deprecated("Deprecated in Java") override fun onBackPressed() { w.evaluateJavascript("window.JATatras&&JATatras()") { if (it != "true") moveTaskToBack(true) } }
    override fun onRequestPermissionsResult(q: Int, p: Array<out String>, g: IntArray) {
        super.onRequestPermissionsResult(q, p, g); if (q != 4) return
        if (g.firstOrNull() == android.content.pm.PackageManager.PERMISSION_GRANTED) micro?.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else micro?.deny(); micro = null
    }
    override fun onDestroy() { w.destroy(); super.onDestroy() }

    private fun tipo(p: String) = when (p.substringAfterLast('.')) { "html" -> "text/html"; "js", "mjs" -> "text/javascript"; "css" -> "text/css"; "json" -> "application/json"; "svg" -> "image/svg+xml"; "png" -> "image/png"; "wasm" -> "application/wasm"; "mp3" -> "audio/mpeg"; else -> "application/octet-stream" }
    private fun servir(p: String): WebResourceResponse {
        val e = try { when {
            ".." in p -> null
            p.startsWith("pistas/") -> File(Taller.casa(this), p.removePrefix("pistas/")).inputStream()
            p.startsWith("recibidos/") -> File(recibidos, p.removePrefix("recibidos/")).inputStream()
            p.startsWith("carpeta/") -> hallados.getOrNull(p.removePrefix("carpeta/").toIntOrNull() ?: -1)?.inputStream()
            else -> assets.open("web/$p")
        } } catch (e: java.io.IOException) { null }
        val t = tipo(p); val c = if (t.startsWith("text") || t.endsWith("json") || t.endsWith("xml")) "utf-8" else null
        return if (e != null) WebResourceResponse(t, c, 200, "OK", mapOf("Cache-Control" to "no-store"), e) else WebResourceResponse("text/plain", "utf-8", 404, "No existe", emptyMap(), "".byteInputStream())
    }

    private fun recibir(i: Intent?) {
        @Suppress("DEPRECATION") val l = when (i?.action) { Intent.ACTION_SEND -> listOfNotNull(i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)); Intent.ACTION_SEND_MULTIPLE -> i.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM).orEmpty(); else -> return }
        i.action = Intent.ACTION_MAIN
        Thread { for (u in l) try {
            if (u.scheme != "content") continue
            val n = contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } ?: "Cancion.mp3"
            val t = File(recibidos, ".tmp"); contentResolver.openInputStream(u)!!.use { e -> FileOutputStream(t).use { e.copyTo(it) } }; t.renameTo(File(recibidos, n.replace(Regex("[/\\\\%#?]"), " ").replace("..", ".")))
        } catch (e: Exception) { android.util.Log.w("FSJAT", "recibir", e); runOnUiThread { android.widget.Toast.makeText(this, "No pude recibir esa canción. Ábrela con «Subir una canción»", android.widget.Toast.LENGTH_LONG).show() } } }.start()
    }

    // —— Partituras que ya están en el celular: solo se listan y se leen ——
    private val hallados = java.util.concurrent.CopyOnWriteArrayList<File>(); private val numeroDe = HashMap<String, Int>() // cada archivo conserva su número aunque se vuelva a buscar
    private val partitura = Regex("(?i).*\\.(gp|gp3|gp4|gp5|gpx|mid|midi|kar|musicxml|mxl|xml)")
    private fun permiso() = if (Build.VERSION.SDK_INT >= 30) Environment.isExternalStorageManager() else checkSelfPermission(android.Manifest.permission.READ_EXTERNAL_STORAGE) == android.content.pm.PackageManager.PERMISSION_GRANTED
    private fun esMusica(f: File) = !f.name.endsWith(".xml", true) || try { f.inputStream().use { e -> val b = ByteArray(4096); val n = e.read(b); n > 0 && Regex("score-(partwise|timewise)").containsMatchIn(String(b, 0, n)) } } catch (e: Exception) { false }
    @Synchronized private fun buscar() {
        val nuevos = ArrayList<File>(); var van = 0; val j = org.json.JSONArray()
        // la memoria del celular y, si tiene, la tarjeta
        val raices = getExternalFilesDirs(null).filterNotNull().map { File(it.path.substringBefore("/Android/")) }.distinct()
        for (r in raices) r.walkTopDown().maxDepth(9).onEnter { !it.name.startsWith(".") && !(it.name == "Android" && it.parentFile == r) }.onFail { _, _ -> }
            .filter { it.isFile && !it.name.startsWith(".") && partitura.matches(it.name) && it.length() in 1..40_000_000 && esMusica(it) }.take(5000 - van).forEach { f ->
                van++; val k = numeroDe.getOrPut(f.path) { nuevos += f; hallados.size + nuevos.size - 1 }; j.put(org.json.JSONArray(listOf((if (r == raices[0]) "" else "Tarjeta de memoria/") + f.parentFile!!.path.removePrefix(r.path).trimStart('/'), f.name, f.length(), f.lastModified(), k)))
            }
        hallados.addAll(nuevos); runOnUiThread { w.evaluateJavascript("JATcarpeta($j)", null) }
    }

    /** Lo que la pantalla le puede pedir a Android. */
    inner class Puente {
        private var sal: FileOutputStream? = null; private val tmp get() = File(cacheDir, "puente.tmp")
        @JavascriptInterface fun abrir() { sal?.close(); sal = FileOutputStream(tmp) }
        @JavascriptInterface fun trozo(b64: String) { sal!!.write(Base64.decode(b64, Base64.NO_WRAP)) }
        /** Lo enviado con trozo() es una grabación: se pone en la fila para separar. */
        @JavascriptInterface fun separar(id: String, nombre: String) {
            sal!!.close(); sal = null; Taller.nuevo(this@MainActivity, id, nombre, tmp)
            runOnUiThread { if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 2) }
        }
        /** Lo enviado con trozo() se guarda en Descargas/Fingerstyle JAT: sobrevive si se desinstala la app. */
        @JavascriptInterface fun guardar(nombre: String, mime: String): Boolean = try {
            sal!!.close(); sal = null; val r = contentResolver; val col = MediaStore.Downloads.EXTERNAL_CONTENT_URI; val dir = Environment.DIRECTORY_DOWNLOADS + "/Fingerstyle JAT/"
            val viejas = ArrayList<Uri>(); r.query(col, arrayOf("_id"), "_display_name=? AND relative_path=?", arrayOf(nombre, dir), null)?.use { while (it.moveToNext()) viejas += ContentUris.withAppendedId(col, it.getLong(0)) }
            val u = r.insert(col, ContentValues().apply { put("_display_name", if (viejas.isEmpty()) nombre else "nueva $nombre"); put("mime_type", mime); put("relative_path", dir); put("is_pending", 1) })!!
            r.openOutputStream(u)!!.use { s -> tmp.inputStream().use { it.copyTo(s) } }; viejas.forEach { try { r.delete(it, null, null) } catch (e: Exception) {} }
            r.update(u, ContentValues().apply { put("is_pending", 0); put("_display_name", nombre) }, null, null); tmp.delete(); true
        } catch (e: Exception) { android.util.Log.w("FSJAT", "guardar", e); false }
        @JavascriptInterface fun permisoArchivos() = permiso()
        @JavascriptInterface fun pedirArchivos() = runOnUiThread {
            if (Build.VERSION.SDK_INT < 30) requestPermissions(arrayOf(android.Manifest.permission.READ_EXTERNAL_STORAGE), 3)
            else try { startActivity(Intent(android.provider.Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName"))) } catch (e: Exception) { startActivity(Intent(android.provider.Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)) }
        }
        @JavascriptInterface fun buscarArchivos() { Thread { try { buscar() } catch (e: Exception) { android.util.Log.w("FSJAT", "buscar", e); runOnUiThread { w.evaluateJavascript("JATcarpeta([])", null) } } }.start() }
        @JavascriptInterface fun trabajos() = Taller.lista(this@MainActivity)
        @JavascriptInterface fun pausar(si: Boolean) = Taller.pausar(this@MainActivity, si)
        @JavascriptInterface fun quitar(id: String) = Taller.quitar(this@MainActivity, id)
        @JavascriptInterface fun recibidos(): String = org.json.JSONArray(this@MainActivity.recibidos.list()?.filter { !it.startsWith(".") }.orEmpty()).toString()
        @JavascriptInterface fun recibido(n: String) { File(this@MainActivity.recibidos, File(n).name).delete() }
        @JavascriptInterface fun despierta(si: Boolean) = runOnUiThread { if (si) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
        @JavascriptInterface fun actualizar() = runOnUiThread { Actualizador.buscar(this@MainActivity, false) }
        @JavascriptInterface fun version() = "1.0.${Actualizador.versionActual(this@MainActivity)}"
    }
    companion object { const val CASA = "fingerstyle.jat" }
}
