// Fingerstyle JAT para Android: la misma aplicación web, con el separador corriendo directo en el celular
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
val numero = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
android {
    namespace = "ec.jat.fingerstyle"; compileSdk = 35
    defaultConfig {
        applicationId = "ec.jat.fingerstyle"; minSdk = 29; targetSdk = 34; versionCode = numero; versionName = "1.0.$numero"
        val abi = (project.findProperty("abi") as String?) ?: "arm64-v8a"      // x86_64 solo para el Android simulado
        ndk { abiFilters += abi }; buildConfigField("boolean", "PRUEBA", (abi != "arm64-v8a").toString())
    }
    signingConfigs { create("jat") { storeFile = file("jat.keystore"); storePassword = "jatdatos"; keyAlias = "jat"; keyPassword = "jatdatos"; storeType = "PKCS12" } }
    buildTypes { getByName("release") { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"); signingConfig = signingConfigs.getByName("jat") } }
    buildFeatures { buildConfig = true }
    androidResources { noCompress += listOf("bin", "wasm") }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    lint { abortOnError = false; checkReleaseBuilds = false }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("web"))
}
// la pantalla es la de la aplicación web (carpeta de arriba): se copia al armar, para no tener dos versiones
val web = tasks.register<Sync>("copiarWeb") {
    from(rootDir.parentFile) { exclude("android/**", "pruebas/**", "*.md", "sw.js", "icono-*.png", "motor/ort*"); into("web") }
    into(layout.buildDirectory.dir("web"))
}
tasks.named("preBuild") { dependsOn(web) }
dependencies { implementation("com.microsoft.onnxruntime:onnxruntime-android:1.20.0") }
