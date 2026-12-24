package com.comoresmarket.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.ProgressBar
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.FileProvider
import java.io.File
import androidx.core.net.toUri
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout

class MainActivity : AppCompatActivity() {

    private companion object {
        const val SITE_URL = "https://www.comores-market.com/"
        val TRUSTED_HOSTS = setOf("comores-market.com", "www.comores-market.com")
    }

    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var swipeRefreshLayout: SwipeRefreshLayout

    // Variable pour maintenir l'écran Splash actif jusqu'à ce que la WebView soit totalement chargée
    private var isWebViewLoaded = false

    // Variable pour stocker la requête de fichier provenant du site web
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingCameraUri: Uri? = null

    private var pendingReceipt: ByteArray? = null
    private val receiptLauncher = registerForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")) { uri ->
        val bytes = pendingReceipt
        pendingReceipt = null
        if (uri != null && bytes != null) {
            try {
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    ?: throw IllegalStateException()
                Toast.makeText(this, "Facture enregistrée", Toast.LENGTH_SHORT).show()
            } catch (_: Exception) {
                Toast.makeText(this, "Enregistrement impossible", Toast.LENGTH_LONG).show()
            }
        }
    }

    private val fileChooserLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == RESULT_OK) {
            val data = result.data
            val results = when {
                data?.clipData != null -> {
                    val count = data.clipData!!.itemCount
                    Array(count) { i -> data.clipData!!.getItemAt(i).uri }
                }
                data?.data != null -> arrayOf(data.data!!)
                pendingCameraUri != null -> arrayOf(pendingCameraUri!!)
                else -> null
            }
            filePathCallback?.onReceiveValue(results)
        } else {
            filePathCallback?.onReceiveValue(null)
        }
        filePathCallback = null
        pendingCameraUri = null
    }

    fun saveReceiptPdf(fileName: String, data: String) {
        runOnUiThread {
            if (pendingReceipt != null) return@runOnUiThread
            try {
                val bytes = android.util.Base64.decode(data, android.util.Base64.DEFAULT)
                if (bytes.isEmpty() || bytes.size > 5 * 1024 * 1024) throw IllegalArgumentException()
                pendingReceipt = bytes
                val name = fileName.replace(Regex("[^a-zA-Z0-9_.-]"), "_").take(100)
                receiptLauncher.launch(name.ifBlank { "Facture.pdf" })
            } catch (_: Exception) {
                pendingReceipt = null
                Toast.makeText(this, "Impossible de préparer la facture", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun createCameraIntent(): Intent? {
        val directory = File(cacheDir, "camera").apply { mkdirs() }
        val photo = File.createTempFile("capture_", ".jpg", directory)
        val uri = FileProvider.getUriForFile(this, "$packageName.camera", photo)
        val intent = Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).apply {
            putExtra(android.provider.MediaStore.EXTRA_OUTPUT, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        }
        pendingCameraUri = uri
        return intent
    }

    private fun showPhotoOptions(onCamera: () -> Unit, onGallery: () -> Unit, onCancel: () -> Unit) {
        val dialog = android.app.Dialog(this)
        dialog.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE)
        dialog.setContentView(R.layout.photo_options)
        dialog.setOnCancelListener { onCancel() }
        dialog.findViewById<View>(R.id.photo_camera_option).setOnClickListener {
            dialog.dismiss()
            onCamera()
        }
        dialog.findViewById<View>(R.id.photo_gallery_option).setOnClickListener {
            dialog.dismiss()
            onGallery()
        }
        dialog.findViewById<View>(R.id.photo_close).setOnClickListener { dialog.cancel() }
        dialog.show()
        dialog.window?.apply {
            setBackgroundDrawable(android.graphics.drawable.ColorDrawable(Color.TRANSPARENT))
            setGravity(android.view.Gravity.BOTTOM)
            val maxWidth = (500 * resources.displayMetrics.density).toInt()
            setLayout(minOf(resources.displayMetrics.widthPixels, maxWidth), android.view.ViewGroup.LayoutParams.WRAP_CONTENT)
            addFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND)
            setDimAmount(0.45f)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        // 1. Maintien de la Splash Screen native jusqu'au chargement complet
        val splashScreen = installSplashScreen()
        splashScreen.setKeepOnScreenCondition { !isWebViewLoaded }

        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        supportActionBar?.hide()

        webView = findViewById(R.id.median_webview)
        progressBar = findViewById(R.id.loading_progress)
        swipeRefreshLayout = findViewById(R.id.swipe_refresh)

        // Définition explicite de l'arrière-plan de la WebView en blanc (évite tout flash noir)
        webView.setBackgroundColor(Color.WHITE)

        // Sécurité : délai d'expiration de 3.5s max pour libérer le splash même en connexion très lente
        webView.postDelayed({
            isWebViewLoaded = true
        }, 3500)

        // Configuration du Swipe to Refresh
        swipeRefreshLayout.setOnRefreshListener {
            webView.reload()
        }

        webView.viewTreeObserver.addOnScrollChangedListener {
            swipeRefreshLayout.isEnabled = webView.scrollY == 0
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.userAgentString += " ComoresMarketApp/1.0"

        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                progressBar.visibility = View.VISIBLE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                progressBar.visibility = View.GONE
                swipeRefreshLayout.isRefreshing = false
                
                // Maintien de l'écran Splash terminé : la page web est prête !
                isWebViewLoaded = true

                CookieManager.getInstance().flush()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                swipeRefreshLayout.isRefreshing = false
                progressBar.visibility = View.GONE
                isWebViewLoaded = true
                if (request?.isForMainFrame == true) {
                    Toast.makeText(this@MainActivity, "Erreur de connexion", Toast.LENGTH_SHORT).show()
                }
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                return handleUrl(url)
            }

            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                return handleUrl(url ?: return false)
            }

            private fun handleUrl(url: String): Boolean {
                if (url.startsWith("comoresmarket://")) {
                    val targetUrl = if (url.startsWith("comoresmarket://auth-callback")) {
                        url.replaceFirst("comoresmarket://auth-callback", "https://www.comores-market.com/auth/callback")
                    } else {
                        url.replaceFirst("comoresmarket://", "https://www.comores-market.com/")
                    }
                    webView.loadUrl(targetUrl)
                    return true
                }

                if (url.contains("accounts.google.com") ||
                    url.contains("google.com/o/oauth2") ||
                    url.contains("supabase.co/auth/v1/authorize") ||
                    url.contains("auth/v1/authorize")) {
                    openCustomTab(url)
                    return true
                }

                if (url.startsWith("https://") || url.startsWith("http://")) {
                    if (url.contains("api.whatsapp.com") || url.contains("wa.me")) {
                        try {
                            val intent = Intent(Intent.ACTION_VIEW, url.toUri())
                            startActivity(intent)
                        } catch (_: ActivityNotFoundException) {
                            Toast.makeText(this@MainActivity, "WhatsApp n'est pas installé", Toast.LENGTH_SHORT).show()
                        }
                        return true
                    }
                    if (url.toUri().host !in TRUSTED_HOSTS) {
                        openCustomTab(url)
                        return true
                    }
                    return false
                }

                if (url.startsWith("whatsapp:") || url.startsWith("mailto:") || url.startsWith("tel:")) {
                    try {
                        val intent = Intent(Intent.ACTION_VIEW, url.toUri())
                        startActivity(intent)
                    } catch (_: ActivityNotFoundException) {
                        if (url.startsWith("whatsapp:")) {
                            Toast.makeText(this@MainActivity, "WhatsApp n'est pas installé", Toast.LENGTH_SHORT).show()
                        }
                    }
                    return true
                }

                return false
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                pendingCameraUri = null
                val picker = fileChooserParams?.createIntent()
                if (picker == null) {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = null
                    return true
                }

                fun launchSelection(intent: Intent) {
                    try {
                        fileChooserLauncher.launch(intent)
                    } catch (_: ActivityNotFoundException) {
                        this@MainActivity.filePathCallback?.onReceiveValue(null)
                        this@MainActivity.filePathCallback = null
                        pendingCameraUri = null
                        Toast.makeText(this@MainActivity, "Impossible d'ouvrir la sélection", Toast.LENGTH_LONG).show()
                    }
                }

                fun launchCamera() {
                    val camera = try {
                        createCameraIntent()
                    } catch (_: java.io.IOException) {
                        null
                    }
                    if (camera != null) {
                        launchSelection(camera)
                    } else {
                        this@MainActivity.filePathCallback?.onReceiveValue(null)
                        this@MainActivity.filePathCallback = null
                        Toast.makeText(this@MainActivity, "Impossible de préparer la caméra", Toast.LENGTH_LONG).show()
                    }
                }

                val acceptsImages = fileChooserParams.acceptTypes.any {
                    it.startsWith("image/") || it == "*/*"
                }
                when {
                    acceptsImages && fileChooserParams.isCaptureEnabled -> launchCamera()
                    acceptsImages -> {
                        showPhotoOptions(
                            onCamera = { launchCamera() },
                            onGallery = { launchSelection(picker) },
                            onCancel = {
                                this@MainActivity.filePathCallback?.onReceiveValue(null)
                                this@MainActivity.filePathCallback = null
                            }
                        )
                    }
                    else -> launchSelection(picker)
                }
                return true
            }
        }

        webView.addJavascriptInterface(MedianBridge(this), "MedianBridge")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else if (!handleDeepLink(intent)) {
            webView.loadUrl(SITE_URL)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    override fun onStop() {
        super.onStop()
        CookieManager.getInstance().flush()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleDeepLink(intent)
    }

    private fun openCustomTab(url: String) {
        val finalUrl = if (url.contains("redirect_to=")) {
            url.replace(Regex("redirect_to=([^&]+)"), "redirect_to=comoresmarket://auth-callback")
        } else {
            url
        }

        try {
            val customTabsIntent = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .build()
            customTabsIntent.intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            customTabsIntent.launchUrl(this, finalUrl.toUri())
        } catch (_: Exception) {
            try {
                val intent = Intent(Intent.ACTION_VIEW, finalUrl.toUri())
                startActivity(intent)
            } catch (_: Exception) {
                Toast.makeText(this, "Impossible d'ouvrir le navigateur", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun handleDeepLink(intent: Intent?): Boolean {
        val uri = intent?.data ?: return false
        val urlString = uri.toString()

        if (uri.scheme == "comoresmarket") {
            val targetUrl = if (urlString.startsWith("comoresmarket://auth-callback")) {
                urlString.replaceFirst("comoresmarket://auth-callback", "https://www.comores-market.com/auth/callback")
            } else {
                urlString.replaceFirst("comoresmarket://", "https://www.comores-market.com/")
            }
            webView.loadUrl(targetUrl)
            return true
        }

        if ((uri.scheme == "https" || uri.scheme == "http") && uri.host in TRUSTED_HOSTS) {
            webView.loadUrl(urlString.replaceFirst("http://", "https://"))
            return true
        }

        return false
    }
}

class MedianBridge(private val context: MainActivity) {
    @JavascriptInterface
    @Suppress("unused")
    fun savePdf(fileName: String, data: String) {
        context.saveReceiptPdf(fileName, data)
    }

    @JavascriptInterface
    @Suppress("unused")
    fun showToast(message: String) {
        Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
    }

    @JavascriptInterface
    @Suppress("unused")
    fun shareText(title: String, url: String) {
        val host = Uri.parse(url).host
        if (host !in setOf("comores-market.com", "www.comores-market.com")) return
        context.runOnUiThread {
            val send = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, title)
                putExtra(Intent.EXTRA_TEXT, "$title\n$url")
            }
            try {
                context.startActivity(Intent.createChooser(send, title))
            } catch (_: ActivityNotFoundException) {
                Toast.makeText(context, "Aucune application de partage", Toast.LENGTH_SHORT).show()
            }
        }
    }
}
