package ec.jat.fingerstyle

import ai.onnxruntime.*
import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.*
import android.os.*
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.*
import java.nio.*
import java.nio.channels.FileChannel
import kotlin.math.*

/**
 * Separa las canciones de la fila en 6 pistas (HT-Demucs 6) y escucha sus notas (Basic Pitch), con la pantalla apagada si hace falta.
 * Cada pedazo de 7,8 s queda guardado al terminar: si algo lo corta, sigue desde ahí. Las cuentas son las mismas de js/separar.js y js/escuchar.js.
 */
class Taller : Service() {
    override fun onBind(i: Intent?) = null
    private var pedido = 0
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        pedido = id
        try { startForeground(1, aviso("Preparando", -1)) } catch (e: Exception) { Log.w("FSJAT", "servicio", e); stopSelf(); return START_NOT_STICKY }
        synchronized(cerrojo) { if (hilo == null) hilo = Thread { trabajar() }.apply { start() } }
        return START_STICKY
    }
    private fun aviso(t: String, p: Int, fijo: Boolean = true): Notification {
        val nm = getSystemService(NotificationManager::class.java); if (nm.getNotificationChannel("taller") == null) nm.createNotificationChannel(NotificationChannel("taller", "Pasar canciones a guitarra", NotificationManager.IMPORTANCE_LOW))
        return Notification.Builder(this, "taller").setSmallIcon(R.drawable.ic_nota).setContentTitle(if (fijo) "Pasando a guitarra" else "Canción lista para tocar").setContentText(t).setStyle(Notification.BigTextStyle().bigText(t)).setOngoing(fijo).setAutoCancel(!fijo).setOnlyAlertOnce(true)
            .setContentIntent(PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)).apply { if (fijo) setProgress(100, max(0, p), p < 0) }.build()
    }
    private var ult = 0L
    private fun decir(j: JSONObject, p: Double, t: String) { va = j.getString("id"); parte = p; texto = t; val a = SystemClock.elapsedRealtime(); if (a - ult > 1500) { ult = a; getSystemService(NotificationManager::class.java).notify(1, aviso("${j.getString("nombre")}\n$t", (p * 100).toInt())) } }
    private fun alto(id: String) = pausa(this) || !File(casa(this), "$id/info.json").exists()

    private fun trabajar() {
        Process.setThreadPriority(2)
        val luz = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "jat:fingerstyle").apply { setReferenceCounted(false) }
        try { while (true) {
            val j = synchronized(cerrojo) { val q = if (pausa(this)) null else infos(this).firstOrNull { it.optString("estado") == "espera" }; if (q == null) { hilo = null; va = ""; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(pedido) }; q } ?: return
            luz.acquire(3 * 3600_000L); val id = j.getString("id"); val d = File(casa(this), id)
            try {
                // si Android la cortó tres veces sin avanzar ni un pedazo, no insiste para siempre
                val v = if (j.optInt("tope", -1) == j.optInt("hechas")) j.optInt("veces") + 1 else 1; j.put("tope", j.optInt("hechas")).put("veces", v); anota(this, j); if (v > 3) throw Exception("El celular se quedó sin memoria varias veces. Cierra otras aplicaciones y vuelve a intentarlo")
                if (separar(j, d)) { j.put("estado", "oida"); anota(this, j); d.listFiles()?.forEach { if (it.extension == "ped" || it.name == "crudo.f32") it.delete() }
                    Log.i("FSJAT", "OIDA $id en ${j.optLong("ms") / 1000} s"); getSystemService(NotificationManager::class.java).notify(2, aviso("${j.getString("nombre")}\nToca para abrirla", 0, false)) }
            } catch (e: Throwable) { Log.w("FSJAT", "trabajo", e); if (File(d, "info.json").exists()) { j.put("estado", "error").put("error", if (e is OutOfMemoryError || e is OrtException) "Faltó memoria. Cierra otras aplicaciones y vuelve a intentarlo: lo hecho está guardado" else e.message ?: "No se pudo separar"); anota(this, j) } }
        } } finally { try { luz.release() } catch (e: Exception) {} }
    }

    private fun sesion(env: OrtEnvironment, f: File, hilos: Int) = env.createSession(f.path, OrtSession.SessionOptions().apply { setIntraOpNumThreads(hilos); setOptimizationLevel(OrtSession.SessionOptions.OptLevel.NO_OPT); setCPUArenaAllocator(false); setMemoryPatternOptimization(false) })
    private fun sacar(nombre: String, tam: Long, partes: List<String>): File { // el motor tiene que estar suelto: se saca de la app una sola vez
        val f = File(noBackupFilesDir, nombre); if (f.length() == tam) return f; val t = File(noBackupFilesDir, "$nombre.tmp"); FileOutputStream(t).use { s -> partes.forEach { p -> assets.open("web/motor/$p").use { it.copyTo(s, 1 shl 20) } } }; if (t.length() != tam || !t.renameTo(f)) throw IOException("No hay espacio para preparar el separador"); return f
    }
    private fun enfriar(j: JSONObject, id: String) { val pm = getSystemService(PowerManager::class.java); while (pm.currentThermalStatus >= PowerManager.THERMAL_STATUS_SEVERE && !alto(id)) { decir(j, parte, "El celular está caliente: descansa un momento y sigue solo"); Thread.sleep(15000) } }

    private fun separar(j: JSONObject, d: File): Boolean {
        val id = j.getString("id"); val crudo = File(d, "crudo.f32"); val env = OrtEnvironment.getEnvironment(); val hilos = (Runtime.getRuntime().availableProcessors() / 2).coerceIn(1, 4)
        if (filesDir.usableSpace < 500_000_000L) throw Exception("Falta espacio: deja al menos 500 MB libres en el celular")
        if (!crudo.exists() || !j.has("cuadros")) { decir(j, 0.0, "Leyendo la canción"); val t = File(d, "crudo.tmp"); val (c, sr) = decodificar(File(d, "cancion"), t); val s = c / sr; if (s < 8) throw Exception("Es muy corta: necesito al menos 8 segundos"); if (s > 900) throw Exception("Es muy larga: máximo 15 minutos"); t.renameTo(crudo); j.put("cuadros", c).put("sr", sr); anota(this, j) }
        val cuadros = j.getLong("cuadros"); val sr = j.getInt("sr"); val n = (cuadros * 44100 / sr).toInt(); val total = max(1, ceil((n - ENC) / PASO).toInt()); j.put("total", total)
        val faltan = (0 until total).filter { !File(d, "$it.ped").exists() }; j.put("hechas", total - faltan.size); anota(this, j)
        if (faltan.isNotEmpty()) {
            decir(j, .02, "Preparando el separador"); val ses = sesion(env, sacar("seis.onnx", 63386884L, listOf("seis0.bin", "seis1.bin")), hilos)
            try { RandomAccessFile(crudo, "r").use { raf ->
                val m = raf.channel.map(FileChannel.MapMode.READ_ONLY, 0, crudo.length()).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer()
                fun muestra(k: Int, c: Int): Float { if (k >= n) return 0f; if (sr == 44100) return m.get(2 * k + c); val p = k.toDouble() * sr / 44100; val q = min(p.toLong(), cuadros - 1); val f = (p - q).toFloat(); return m.get((2 * q + c).toInt()) * (1 - f) + m.get((2 * min(q + 1, cuadros - 1) + c).toInt()) * f }
                val x = FloatBuffer.allocate(2 * N); val y = FloatArray(12 * N); val b = ByteBuffer.allocate(6 * M * 2 + 24).order(ByteOrder.LITTLE_ENDIAN); val f = FloatArray(M); var ms = 0L; var nuevos = 0
                for (i in faltan) {
                    enfriar(j, id); if (alto(id)) return false
                    val seg = if (nuevos > 0) ms / nuevos * (total - j.getInt("hechas")) / 1000 else 0
                    decir(j, .02 + .88 * j.getInt("hechas") / total, "Separando los instrumentos: ${j.getInt("hechas")} de $total pedazos" + (if (seg > 90) " · faltan unos ${ceil(seg / 60.0).toInt()} min" else if (seg > 0) " · falta poco" else ""))
                    val t0 = SystemClock.elapsedRealtime(); val ini = floor(i * PASO).toInt(); for (q in 0 until N) { x.put(q, muestra(ini + q, 0)); x.put(N + q, muestra(ini + q, 1)) }
                    OnnxTensor.createTensor(env, x, longArrayOf(1, 2, N.toLong())).use { t -> ses.run(mapOf("mix" to t)).use { r -> (r[0] as OnnxTensor).floatBuffer.get(y) } }
                    b.clear(); for (k in 0 until 6) { val a = k * 2 * N; var g = 1e-9f; for (q in 0 until M) { val z = a + 2 * q; f[q] = (y[z] + y[z + 1] + y[N + z] + y[N + z + 1]) / 4; g = max(g, abs(f[q])) }; b.putFloat(g); for (q in 0 until M) b.putShort((f[q] / g * 32767).roundToInt().toShort()) }
                    val t = File(d, "ped.tmp"); t.writeBytes(b.array()); t.renameTo(File(d, "$i.ped")); val dt = SystemClock.elapsedRealtime() - t0; ms += dt; nuevos++; j.put("hechas", j.getInt("hechas") + 1).put("ms", j.optLong("ms") + dt); anota(this, j); Log.i("FSJAT", "pedazo ${i + 1} de $total en $dt ms")
                }
            } } finally { ses.close() }
        }
        // une los pedazos de cada pista, sin cargar las seis a la vez, y va armando las dos mezclas que necesita el oído
        val t0 = SystemClock.elapsedRealtime(); decir(j, .9, "Uniendo los pedazos"); val nm = n / 2 + 1; val arm = FloatArray(nm); val sola = FloatArray(nm); val niv = HashMap<String, Double>(); var s = FloatArray(nm)
        for ((k, nom) in NOM.withIndex()) {
            s.fill(0f); val b = ByteArray(M * 2 + 4)
            for (i in 0 until total) { RandomAccessFile(File(d, "$i.ped"), "r").use { it.seek(k * (M * 2L + 4)); it.readFully(b) }; val bb = ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN); val g = bb.getFloat() / 32767; val ini = i * PASO
                for (q in 0 until M) { val z = 2 * q; if (ini + z + 1 >= n) break; var v = bb.getShort() * g; if (i > 0 && z < ENC) v *= (z / ENC).toFloat(); if (i < total - 1 && z >= PASO) v *= (1 - (z - PASO) / ENC).toFloat(); s[(ini + z).toInt() shr 1] += v } }
            var e = 0.0; for (v in s) e += v.toDouble() * v; niv[nom] = sqrt(e / nm); val peso = when (nom) { "bajo", "piano" -> 1f; "guitarra" -> 1.6f; "otros" -> .7f; else -> 0f }
            for (q in 0 until nm) { arm[q] += s[q] * peso; if (nom != "bateria") sola[q] += s[q] }; escribir(File(d, "$nom.f32"), s)
        }
        val gu = niv["guitarra"]!!; val esSola = gu > .004 && niv["voz"]!! < gu * .04 && niv["piano"]!! + niv["otros"]!! < gu * .3 && niv["bajo"]!! < gu * (if (niv["bateria"]!! < gu * .05) .5 else .3)
        fun nivela(a: FloatArray, t: Float) { val m = a.maxOf { abs(it) }; if (m > 1e-3f) for (q in a.indices) a[q] *= t / m }; nivela(arm, .7f); nivela(sola, .8f)
        val ses = sesion(env, sacar("notas.onnx", 230444L, listOf("notas.bin")), hilos)
        try { val que = if (esSola) listOf("solo") else listOf("voz", "bajo", "guitarra", "piano", "otros", "arm")
            for ((q, nom) in que.withIndex()) { if (alto(id)) return false; decir(j, .91 + .08 * q / que.size, "Escuchando las notas: " + (if (nom == "arm") "acordes" else if (nom == "solo") "guitarra" else nom)); notas(env, ses, if (nom == "arm") arm else if (nom == "solo") sola else leer(File(d, "$nom.f32"), s), File(d, "$nom.not")) }
        } finally { ses.close() }
        j.put("solo", esSola).put("ms", j.optLong("ms") + SystemClock.elapsedRealtime() - t0); return true
    }
    private fun escribir(f: File, a: FloatArray) = RandomAccessFile(f, "rw").use { r -> r.setLength(a.size * 4L); r.channel.map(FileChannel.MapMode.READ_WRITE, 0, a.size * 4L).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer().put(a); Unit }
    private fun leer(f: File, a: FloatArray): FloatArray { RandomAccessFile(f, "r").use { it.channel.map(FileChannel.MapMode.READ_ONLY, 0, a.size * 4L).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer().get(a) }; return a }

    /** Igual que cuadros() de js/escuchar.js: qué suena y qué empieza, 88 teclas por cuadro. */
    private fun notas(env: OrtEnvironment, s: OrtSession, a: FloatArray, sale: File) {
        val V = 43844; val sol = 7680; val nT = a.size / 256; val F = FloatArray(nT * 88); val O = FloatArray(nT * 88); val w = FloatBuffer.allocate(V); val y = FloatArray(172 * 88); var i = 0
        val so = s.outputNames.first { it.endsWith(":1") }; val ao = s.outputNames.first { it.endsWith(":2") }
        while (((i + 128) / 256) < nT) {
            val c = (i + 128) / 256; val k = i - sol / 2; var hay = false; for (q in 0 until V) { val v = if (k + q in a.indices) a[k + q] else 0f; w.put(q, v); if (abs(v) > .004f) hay = true }
            val u = min(142, nT - c); if (hay) OnnxTensor.createTensor(env, w, longArrayOf(1, V.toLong(), 1)).use { t -> s.run(mapOf(s.inputNames.first() to t), setOf(so, ao)).use { r -> for ((o, de) in listOf(so to F, ao to O)) { (r.get(o).get() as OnnxTensor).floatBuffer.get(y); System.arraycopy(y, 15 * 88, de, c * 88, u * 88) } } }
            i += V - sol
        }
        escribir(sale, F + O)
    }

    private fun decodificar(de: File, sale: File): Pair<Long, Int> {
        val ex = MediaExtractor(); var dec: MediaCodec? = null; var c = 0L; var sr = 0
        try { FileInputStream(de).use { ex.setDataSource(it.fd) }; val p = (0 until ex.trackCount).firstOrNull { ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true } ?: throw IOException(); ex.selectTrack(p); val fm = ex.getTrackFormat(p)
            dec = MediaCodec.createDecoderByType(fm.getString(MediaFormat.KEY_MIME)!!); dec.configure(fm, null, null, 0); dec.start(); sr = fm.getInteger(MediaFormat.KEY_SAMPLE_RATE); var ch = fm.getInteger(MediaFormat.KEY_CHANNEL_COUNT); var flot = false; val inf = MediaCodec.BufferInfo(); var fin = false
            DataOutputStream(BufferedOutputStream(FileOutputStream(sale), 1 shl 20)).use { out -> val bb = ByteBuffer.allocate(65536).order(ByteOrder.LITTLE_ENDIAN)
                while (true) {
                    if (!fin) { val i = dec.dequeueInputBuffer(10000); if (i >= 0) { val k = ex.readSampleData(dec.getInputBuffer(i)!!, 0); if (k < 0) { dec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fin = true } else { dec.queueInputBuffer(i, 0, k, ex.sampleTime, 0); ex.advance() } } }
                    val o = dec.dequeueOutputBuffer(inf, 10000)
                    if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) dec.outputFormat.let { sr = it.getInteger(MediaFormat.KEY_SAMPLE_RATE); ch = it.getInteger(MediaFormat.KEY_CHANNEL_COUNT); flot = it.containsKey(MediaFormat.KEY_PCM_ENCODING) && it.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT }
                    else if (o >= 0) { val b = dec.getOutputBuffer(o)!!.order(ByteOrder.LITTLE_ENDIAN); b.position(inf.offset); b.limit(inf.offset + inf.size); val k = inf.size / (if (flot) 4 else 2) / ch
                        for (i in 0 until k) { var l = 0f; var r = 0f; for (q in 0 until ch) { val v = if (flot) b.getFloat() else b.getShort() / 32768f; if (q == 0) { l = v; r = v } else if (q == 1) r = v }; bb.putFloat(l); bb.putFloat(r); if (!bb.hasRemaining()) { out.write(bb.array()); bb.clear() } }
                        c += k; dec.releaseOutputBuffer(o, false); if (inf.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break }
                }; out.write(bb.array(), 0, bb.position()) }
        } catch (e: Exception) { throw Exception("No pude leer el sonido de ese archivo") } finally { try { dec?.release() } catch (e: Exception) {}; ex.release() }
        return c to sr
    }

    companion object {
        const val N = 343980; const val M = N / 2; const val ENC = N / 8.0; const val PASO = N - ENC; val NOM = listOf("bateria", "bajo", "otros", "voz", "guitarra", "piano")
        private val cerrojo = Any(); private var hilo: Thread? = null
        @Volatile private var va = ""; @Volatile private var parte = 0.0; @Volatile private var texto = ""
        fun casa(c: Context) = File(c.noBackupFilesDir, "trabajos").apply { mkdirs() }
        private fun limpio(id: String) = id.also { require(it.matches(Regex("[a-z0-9]+"))) }
        private fun anota(c: Context, j: JSONObject) { val d = File(casa(c), j.getString("id")); val t = File(d, "info.tmp"); if (File(d, "info.json").exists()) { t.writeText(j.toString()); t.renameTo(File(d, "info.json")) } }
        private fun infos(c: Context) = casa(c).listFiles().orEmpty().mapNotNull { try { JSONObject(File(it, "info.json").readText()) } catch (e: Exception) { null } }.sortedBy { it.optLong("fecha") }
        private fun pausa(c: Context) = c.getSharedPreferences("taller", 0).getBoolean("pausa", false)
        fun nuevo(c: Context, id: String, nombre: String, f: File) { val d = File(casa(c), limpio(id)).apply { mkdirs() }; f.copyTo(File(d, "cancion"), true); f.delete(); File(d, "info.json").writeText(JSONObject().put("id", id).put("nombre", nombre).put("fecha", System.currentTimeMillis()).put("estado", "espera").toString()); pausar(c, false) }
        fun pausar(c: Context, si: Boolean) { c.getSharedPreferences("taller", 0).edit().putBoolean("pausa", si).commit(); if (!si) { infos(c).filter { it.optString("estado") == "error" }.forEach { anota(c, it.put("estado", "espera").put("veces", 0).put("tope", -1)) }; seguir(c) } }
        fun seguir(c: Context) { if (!pausa(c) && infos(c).any { it.optString("estado") == "espera" }) try { c.startForegroundService(Intent(c, Taller::class.java)) } catch (e: Exception) { Log.w("FSJAT", "seguir", e) } }
        fun quitar(c: Context, id: String) { val d = File(casa(c), limpio(id)); File(d, "info.json").delete(); d.deleteRecursively() }
        fun lista(c: Context): String = JSONArray(infos(c).map { j -> JSONObject().put("id", j["id"]).put("nombre", j["nombre"]).put("estado", if (j["estado"] == "espera" && pausa(c)) "pausa" else if (j["id"] == va && j["estado"] == "espera") "va" else j["estado"]).put("solo", j.optBoolean("solo")).put("error", j.optString("error")).put("ms", j.optLong("ms"))
            .put("p", if (j["id"] == va) parte else if (j["estado"] == "oida") 1.0 else .9 * j.optInt("hechas") / max(1, j.optInt("total"))).put("t", if (j["id"] == va) texto else "") }).toString()
    }
}
