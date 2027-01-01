// Piano JAT para Android: la misma página web, dentro del celular (abre sin internet)
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
val numero = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
android {
    namespace = "ec.jat.piano"; compileSdk = 35
    defaultConfig {
        applicationId = "ec.jat.piano"; minSdk = 29; targetSdk = 34; versionCode = numero; versionName = "1.0.$numero"
        buildConfigField("boolean", "PRUEBA", ((project.findProperty("prueba") as String?) != null).toString())      // solo para el Android simulado
    }
    signingConfigs { create("jat") { storeFile = file("jat.keystore"); storePassword = "jatdatos"; keyAlias = "jat"; keyPassword = "jatdatos"; storeType = "PKCS12" } }
    buildTypes { getByName("release") { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"); signingConfig = signingConfigs.getByName("jat") } }
    buildFeatures { buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    lint { abortOnError = false; checkReleaseBuilds = false }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("web"))
}
// la pantalla es la de la aplicación web (carpeta de arriba): se copia al armar, para no tener dos versiones
val web = tasks.register<Sync>("copiarWeb") {
    from(rootDir.parentFile) { exclude("android/**", "pruebas/**", "*.md", "icono-*.png", "app.webmanifest"); into("web") }
    into(layout.buildDirectory.dir("web"))
}
tasks.named("preBuild") { dependsOn(web) }
