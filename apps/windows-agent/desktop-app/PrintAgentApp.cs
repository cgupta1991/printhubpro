using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Printing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

[assembly: AssemblyTitle("PrintHub Pro Desktop Software")]
[assembly: AssemblyDescription("Native Windows PC Software wrapping PrintHub Pro Agent UI with Hardware Spooler & OTA Auto-Updater")]
[assembly: AssemblyCompany("PrintHub Pro")]
[assembly: AssemblyProduct("PrintHub Pro Desktop")]
[assembly: AssemblyVersion("3.7.0.0")]
[assembly: AssemblyFileVersion("3.7.0.0")]

namespace AutoPrintAgent
{
    public class DesktopConfig
    {
        public string shopCode = "";
        public string apiUrl = AppStorage.DEFAULT_API_URL;
        public string webUrl = AppStorage.DEFAULT_WEB_URL;
        public bool autoCheckUpdates = true;
    }

    public class UpdateInfoDto
    {
        public bool success;
        public string installedVersion = "v3.7.0";
        public string currentVersion = "v3.7.0";
        public string minSupportedVersion = "v3.0.0";
        public string channel = "STABLE";
        public string releaseDate = "";
        public string releaseNotes = "";
        public string downloadUrl = "/downloads/PrintAgent-Setup.exe";
        public string standaloneUrl = "/downloads/PrintAgent.exe";
        public bool forceUpdate;
        public bool hasUpdate;
        public bool isBelowMinimum;
        public bool mustUpdate;
        public string error = "";
    }

    public static class AppStorage
    {
        public const string APP_VERSION = "v3.7.0";
        public const string CHANNEL = "STABLE";
        public const int BRIDGE_PORT = 41999;
        public const string DEFAULT_API_URL = "https://printhub.growwia.com";
        public const string DEFAULT_WEB_URL = "https://printhub.growwia.com";

        public static string GetAppDir()
        {
            string dir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "PrintHubPro"
            );
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
            return dir;
        }

        public static string GetRuntimeDir()
        {
            string dir = Path.Combine(GetAppDir(), "runtime\\" + APP_VERSION);
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
            return dir;
        }

        public static string GetWebRootDir()
        {
            return Path.Combine(GetRuntimeDir(), "web");
        }

        public static string GetConfigPath()
        {
            return Path.Combine(GetAppDir(), "config.json");
        }

        public static DesktopConfig LoadConfig()
        {
            DesktopConfig cfg = new DesktopConfig();
            try
            {
                string primary = GetConfigPath();
                string legacy = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "PrintHubAgent",
                    "config.json"
                );
                string source = File.Exists(primary) ? primary : (File.Exists(legacy) ? legacy : null);
                if (source != null)
                {
                    string json = File.ReadAllText(source, Encoding.UTF8);
                    JavaScriptSerializer js = new JavaScriptSerializer();
                    Dictionary<string, object> map = js.Deserialize<Dictionary<string, object>>(json);
                    if (map != null)
                    {
                        bool migrated = false;
                        if (map.ContainsKey("shopCode") && map["shopCode"] != null) cfg.shopCode = map["shopCode"].ToString().Trim().ToUpperInvariant();
                        if (map.ContainsKey("apiUrl") && map["apiUrl"] != null && !string.IsNullOrEmpty(map["apiUrl"].ToString().Trim()))
                        {
                            string loadedApi = map["apiUrl"].ToString().Trim().TrimEnd('/');
                            if (string.Equals(loadedApi, "https://prithub.growwia.com", StringComparison.OrdinalIgnoreCase) ||
                                string.Equals(loadedApi, "http://prithub.growwia.com", StringComparison.OrdinalIgnoreCase))
                            {
                                loadedApi = DEFAULT_API_URL;
                                migrated = true;
                            }
                            cfg.apiUrl = loadedApi;
                        }
                        if (map.ContainsKey("webUrl") && map["webUrl"] != null && !string.IsNullOrEmpty(map["webUrl"].ToString().Trim()))
                        {
                            string loadedWeb = map["webUrl"].ToString().Trim().TrimEnd('/');
                            if (string.Equals(loadedWeb, "https://prithub.growwia.com", StringComparison.OrdinalIgnoreCase) ||
                                string.Equals(loadedWeb, "http://prithub.growwia.com", StringComparison.OrdinalIgnoreCase))
                            {
                                loadedWeb = DEFAULT_WEB_URL;
                                migrated = true;
                            }
                            cfg.webUrl = loadedWeb;
                        }
                        if (map.ContainsKey("autoCheckUpdates")) cfg.autoCheckUpdates = Convert.ToBoolean(map["autoCheckUpdates"]);
                        if (migrated) SaveConfig(cfg);
                    }
                }
                else
                {
                    SaveConfig(cfg);
                }
            }
            catch { }
            return cfg;
        }

        public static void SaveConfig(DesktopConfig cfg)
        {
            try
            {
                JavaScriptSerializer js = new JavaScriptSerializer();
                File.WriteAllText(GetConfigPath(), js.Serialize(cfg), Encoding.UTF8);
            }
            catch { }
        }

        public static List<string> GetInstalledPrinters()
        {
            List<string> list = new List<string>();
            try
            {
                foreach (string p in PrinterSettings.InstalledPrinters)
                {
                    if (!string.IsNullOrEmpty(p)) list.Add(p);
                }
            }
            catch { }
            return list;
        }

        public static string GetDefaultPrinter()
        {
            try
            {
                return new PrinterSettings().PrinterName ?? "";
            }
            catch { return ""; }
        }

        public static string BuildHealthJson(DesktopConfig cfg)
        {
            List<string> printers = GetInstalledPrinters();
            string defPrinter = GetDefaultPrinter();
            Dictionary<string, object> payload = new Dictionary<string, object>();
            payload["success"] = true;
            payload["app"] = "PrintHub Pro Desktop Software";
            payload["version"] = APP_VERSION;
            payload["channel"] = CHANNEL;
            payload["machineName"] = Environment.MachineName;
            payload["installDir"] = GetAppDir();
            payload["shopCode"] = cfg.shopCode;
            payload["apiUrl"] = cfg.apiUrl;
            payload["webUrl"] = cfg.webUrl;
            payload["bridgePort"] = BRIDGE_PORT;
            payload["desktopShell"] = "WebView2";
            payload["printerCount"] = printers.Count;
            payload["defaultPrinter"] = defPrinter;

            List<Dictionary<string, object>> pObjs = new List<Dictionary<string, object>>();
            foreach (string p in printers)
            {
                Dictionary<string, object> it = new Dictionary<string, object>();
                it["name"] = p;
                it["isDefault"] = string.Equals(p, defPrinter, StringComparison.OrdinalIgnoreCase);
                pObjs.Add(it);
            }
            payload["printers"] = pObjs;
            return new JavaScriptSerializer().Serialize(payload);
        }

        public static UpdateInfoDto CheckCloudUpdate(DesktopConfig cfg)
        {
            UpdateInfoDto info = new UpdateInfoDto();
            try
            {
                string api = string.IsNullOrEmpty(cfg.apiUrl) ? DEFAULT_API_URL : cfg.apiUrl.TrimEnd('/');
                string url = api + "/api/v1/public/agent/update-check?currentVersion=" + Uri.EscapeDataString(APP_VERSION);
                if (!string.IsNullOrEmpty(cfg.shopCode))
                {
                    url += "&shopCode=" + Uri.EscapeDataString(cfg.shopCode);
                }
                using (WebClient wc = new WebClient())
                {
                    wc.Encoding = Encoding.UTF8;
                    wc.Headers.Add("x-agent-version", APP_VERSION);
                    string raw = wc.DownloadString(url);
                    JavaScriptSerializer js = new JavaScriptSerializer();
                    Dictionary<string, object> root = js.Deserialize<Dictionary<string, object>>(raw);
                    if (root != null && root.ContainsKey("data") && root["data"] is Dictionary<string, object>)
                    {
                        Dictionary<string, object> d = (Dictionary<string, object>)root["data"];
                        info.success = true;
                        if (d.ContainsKey("currentVersion") && d["currentVersion"] != null) info.currentVersion = d["currentVersion"].ToString();
                        if (d.ContainsKey("minSupportedVersion") && d["minSupportedVersion"] != null) info.minSupportedVersion = d["minSupportedVersion"].ToString();
                        if (d.ContainsKey("channel") && d["channel"] != null) info.channel = d["channel"].ToString();
                        if (d.ContainsKey("releaseDate") && d["releaseDate"] != null) info.releaseDate = d["releaseDate"].ToString();
                        if (d.ContainsKey("releaseNotes") && d["releaseNotes"] != null) info.releaseNotes = d["releaseNotes"].ToString();
                        if (d.ContainsKey("downloadUrl") && d["downloadUrl"] != null) info.downloadUrl = d["downloadUrl"].ToString();
                        if (d.ContainsKey("standaloneUrl") && d["standaloneUrl"] != null) info.standaloneUrl = d["standaloneUrl"].ToString();
                        if (d.ContainsKey("forceUpdate")) info.forceUpdate = Convert.ToBoolean(d["forceUpdate"]);
                        if (d.ContainsKey("hasUpdate")) info.hasUpdate = Convert.ToBoolean(d["hasUpdate"]);
                        if (d.ContainsKey("isBelowMinimum")) info.isBelowMinimum = Convert.ToBoolean(d["isBelowMinimum"]);
                        if (d.ContainsKey("mustUpdate")) info.mustUpdate = Convert.ToBoolean(d["mustUpdate"]);
                    }
                }
            }
            catch (Exception ex)
            {
                info.success = false;
                info.error = ex.Message;
            }
            return info;
        }
    }

    public static class RuntimeExtractor
    {
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool SetDllDirectory(string lpPathName);

        private static string runtimeDirCache;

        public static void PrepareRuntime()
        {
            string rtDir = AppStorage.GetRuntimeDir();
            runtimeDirCache = rtDir;
            Assembly asm = Assembly.GetExecutingAssembly();

            string[] dllNames = {
                "Microsoft.Web.WebView2.Core.dll",
                "Microsoft.Web.WebView2.WinForms.dll",
                "WebView2Loader.dll"
            };
            foreach (string resName in dllNames)
            {
                string destPath = Path.Combine(rtDir, resName);
                if (!File.Exists(destPath))
                {
                    using (Stream s = asm.GetManifestResourceStream(resName))
                    {
                        if (s != null)
                        {
                            using (FileStream fs = File.Create(destPath))
                            {
                                s.CopyTo(fs);
                            }
                        }
                    }
                }
            }

            string webDir = AppStorage.GetWebRootDir();
            string indexPath = Path.Combine(webDir, "index.html");
            string stampPath = Path.Combine(rtDir, "web.stamp");
            using (Stream zs = asm.GetManifestResourceStream("web_dist.zip"))
            {
                if (zs != null)
                {
                    string expectedStamp = AppStorage.APP_VERSION + ":" + zs.Length;
                    string currentStamp = File.Exists(stampPath) ? File.ReadAllText(stampPath) : "";
                    if (!File.Exists(indexPath) || currentStamp != expectedStamp)
                    {
                        string tempZip = Path.Combine(Path.GetTempPath(), "printhub_web_" + Guid.NewGuid().ToString("N") + ".zip");
                        using (FileStream fs = File.Create(tempZip)) { zs.CopyTo(fs); }
                        if (Directory.Exists(webDir)) Directory.Delete(webDir, true);
                        Directory.CreateDirectory(webDir);
                        ZipFile.ExtractToDirectory(tempZip, webDir);
                        try { File.Delete(tempZip); } catch { }
                        File.WriteAllText(stampPath, expectedStamp);
                    }
                }
            }

            SetDllDirectory(rtDir);
            AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs args)
            {
                string name = new AssemblyName(args.Name).Name + ".dll";
                string candidate = Path.Combine(runtimeDirCache, name);
                if (File.Exists(candidate))
                {
                    return Assembly.LoadFrom(candidate);
                }
                return null;
            };
        }
    }

    public class DesktopWebViewForm : Form
    {
        [DllImport("user32.dll")]
        private static extern bool ReleaseCapture();

        [DllImport("user32.dll")]
        private static extern IntPtr SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);

        private const int WM_NCHITTEST = 0x84;
        private const int WM_NCLBUTTONDOWN = 0xA1;
        private const int HTCAPTION = 2;
        private const int RESIZE_BORDER = 6;

        private DesktopConfig cfg;
        private NotifyIcon trayIcon;
        private WebView2 webView;
        private TcpListener bridgeListener;
        private Thread bridgeThread;
        private bool isRunning = true;
        private bool allowFullExit = false;
        private int activePort = AppStorage.BRIDGE_PORT;

        public DesktopWebViewForm(bool startMinimized, bool justUpdated)
        {
            this.cfg = AppStorage.LoadConfig();

            this.AutoScaleMode = AutoScaleMode.None;
            float dpiScale = 1.0F;
            try { using (Graphics g = this.CreateGraphics()) { dpiScale = Math.Max(1.0F, g.DpiX / 96.0F); } } catch { }
            Rectangle wa = Screen.PrimaryScreen != null ? Screen.PrimaryScreen.WorkingArea : new Rectangle(0, 0, 1280, 820);
            int targetW = Math.Min(wa.Width - 24, Math.Max(800, (int)Math.Round(1240 * dpiScale)));
            int targetH = Math.Min(wa.Height - 24, Math.Max(560, (int)Math.Round(800 * dpiScale)));

            this.Text = "PrintHub Pro — Print Agent " + AppStorage.APP_VERSION;
            this.Size = new Size(targetW, targetH);
            this.MinimumSize = new Size(Math.Min(wa.Width - 24, (int)Math.Round(880 * dpiScale)), Math.Min(wa.Height - 24, (int)Math.Round(560 * dpiScale)));
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.None;
            this.BackColor = Color.FromArgb(24, 24, 31);
            this.Padding = new Padding(4);
            try { this.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            this.FormClosing += delegate(object sender, FormClosingEventArgs e)
            {
                if (!allowFullExit && e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    HideToTray();
                }
            };

            SetupTrayIcon();
            StartLocalWebAndHardwareServer();
            InitWebViewHost();

            if (justUpdated)
            {
                trayIcon.ShowBalloonTip(4000, "PrintHub Pro Updated!", "Desktop software updated to " + AppStorage.APP_VERSION + ".", ToolTipIcon.Info);
            }
            if (startMinimized)
            {
                HideToTray();
            }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WM_NCHITTEST && this.WindowState == FormWindowState.Normal)
            {
                base.WndProc(ref m);
                Point pt = this.PointToClient(new Point(m.LParam.ToInt32() & 0xFFFF, m.LParam.ToInt32() >> 16));
                if (pt.X <= RESIZE_BORDER && pt.Y <= RESIZE_BORDER) { m.Result = (IntPtr)13; return; }
                if (pt.X >= ClientSize.Width - RESIZE_BORDER && pt.Y <= RESIZE_BORDER) { m.Result = (IntPtr)14; return; }
                if (pt.X <= RESIZE_BORDER && pt.Y >= ClientSize.Height - RESIZE_BORDER) { m.Result = (IntPtr)16; return; }
                if (pt.X >= ClientSize.Width - RESIZE_BORDER && pt.Y >= ClientSize.Height - RESIZE_BORDER) { m.Result = (IntPtr)17; return; }
                if (pt.X <= RESIZE_BORDER) { m.Result = (IntPtr)10; return; }
                if (pt.X >= ClientSize.Width - RESIZE_BORDER) { m.Result = (IntPtr)11; return; }
                if (pt.Y <= RESIZE_BORDER) { m.Result = (IntPtr)12; return; }
                if (pt.Y >= ClientSize.Height - RESIZE_BORDER) { m.Result = (IntPtr)15; return; }
                return;
            }
            base.WndProc(ref m);
        }

        private void InitWebViewHost()
        {
            webView = new WebView2();
            webView.Dock = DockStyle.Fill;
            webView.DefaultBackgroundColor = Color.FromArgb(244, 245, 248);
            this.Controls.Add(webView);

            webView.CoreWebView2InitializationCompleted += delegate(object sender, CoreWebView2InitializationCompletedEventArgs e)
            {
                if (!e.IsSuccess)
                {
                    MessageBox.Show(
                        "Microsoft Edge WebView2 Runtime failed to initialize:\n" + (e.InitializationException != null ? e.InitializationException.Message : "Unknown error"),
                        "PrintHub Pro Desktop",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                CoreWebView2 core = webView.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsNonClientRegionSupportEnabled = true;

                core.NewWindowRequested += delegate(object ws, CoreWebView2NewWindowRequestedEventArgs nw)
                {
                    if (!string.IsNullOrEmpty(nw.Uri) && (nw.Uri.StartsWith("https://") || nw.Uri.StartsWith("http://")))
                    {
                        if (!nw.Uri.StartsWith("http://127.0.0.1:" + AppStorage.BRIDGE_PORT))
                        {
                            nw.Handled = true;
                            try { Process.Start(new ProcessStartInfo { FileName = nw.Uri, UseShellExecute = true }); } catch { }
                        }
                    }
                };

                core.WebMessageReceived += delegate(object ws, CoreWebView2WebMessageReceivedEventArgs wm)
                {
                    try
                    {
                        JavaScriptSerializer js = new JavaScriptSerializer();
                        Dictionary<string, object> msg = js.Deserialize<Dictionary<string, object>>(wm.WebMessageAsJson);
                        if (msg != null && msg.ContainsKey("action") && msg["action"] != null)
                        {
                            HandleWindowAction(msg["action"].ToString());
                        }
                    }
                    catch { }
                };

                string appUrl = "http://127.0.0.1:" + activePort
                    + "/?portal=agent&desktop=1&agentVersion=" + Uri.EscapeDataString(AppStorage.APP_VERSION);
                if (!string.IsNullOrEmpty(cfg.shopCode))
                {
                    appUrl += "&shop=" + Uri.EscapeDataString(cfg.shopCode);
                }
                webView.Source = new Uri(appUrl);
            };

            string userDataDir = Path.Combine(AppStorage.GetAppDir(), "webview2-profile");
            if (!Directory.Exists(userDataDir)) Directory.CreateDirectory(userDataDir);
            CoreWebView2Environment.CreateAsync(null, userDataDir).ContinueWith(delegate(System.Threading.Tasks.Task<CoreWebView2Environment> task)
            {
                if (task.IsFaulted || task.Result == null) return;
                try
                {
                    this.BeginInvoke(new MethodInvoker(delegate
                    {
                        webView.EnsureCoreWebView2Async(task.Result);
                    }));
                }
                catch { }
            });
        }

        private void HandleWindowAction(string action)
        {
            string a = (action ?? "").ToLowerInvariant();
            if (a == "drag" && this.WindowState == FormWindowState.Normal)
            {
                ReleaseCapture();
                SendMessage(this.Handle, WM_NCLBUTTONDOWN, HTCAPTION, 0);
            }
            else if (a == "minimize")
            {
                this.WindowState = FormWindowState.Minimized;
            }
            else if (a == "maximize")
            {
                this.WindowState = (this.WindowState == FormWindowState.Maximized) ? FormWindowState.Normal : FormWindowState.Maximized;
            }
            else if (a == "hide")
            {
                HideToTray();
            }
            else if (a == "show")
            {
                ShowFromTray();
            }
        }

        private void HideToTray()
        {
            this.Hide();
            this.ShowInTaskbar = false;
            if (trayIcon != null)
            {
                trayIcon.ShowBalloonTip(2500, "PrintHub Pro Running", "Auto-print service & hardware bridge active in background.", ToolTipIcon.Info);
            }
        }

        private void ShowFromTray()
        {
            this.Show();
            this.ShowInTaskbar = true;
            if (this.WindowState == FormWindowState.Minimized) this.WindowState = FormWindowState.Normal;
            this.Activate();
        }

        private void SetupTrayIcon()
        {
            ContextMenuStrip menu = new ContextMenuStrip();

            string shopLabel = string.IsNullOrEmpty(cfg.shopCode) ? "Connect Shop" : cfg.shopCode;
            ToolStripMenuItem openIt = new ToolStripMenuItem("Open PrintHub Pro Desktop (" + shopLabel + ")");
            openIt.Font = new Font(openIt.Font, FontStyle.Bold);
            openIt.Click += delegate { ShowFromTray(); };
            menu.Items.Add(openIt);

            ToolStripMenuItem cfgIt = new ToolStripMenuItem("Configure Server URL & Shop...");
            cfgIt.Click += delegate { ShowServerSettingsDialog(); };
            menu.Items.Add(cfgIt);

            ToolStripMenuItem updIt = new ToolStripMenuItem("Check for Updates (" + AppStorage.APP_VERSION + ")");
            updIt.Click += delegate { InteractiveUpdateCheck(); };
            menu.Items.Add(updIt);

            ToolStripMenuItem printersIt = new ToolStripMenuItem("Show Installed Printers");
            printersIt.Click += delegate
            {
                List<string> list = AppStorage.GetInstalledPrinters();
                MessageBox.Show(
                    list.Count == 0 ? "No printers found." : "Detected Windows Printers:\n- " + string.Join("\n- ", list.ToArray()),
                    "Hardware Bridge",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            };
            menu.Items.Add(printersIt);

            menu.Items.Add(new ToolStripSeparator());
            ToolStripMenuItem exitIt = new ToolStripMenuItem("Exit PrintHub Pro");
            exitIt.Click += delegate { FullShutdown(); };
            menu.Items.Add(exitIt);

            trayIcon = new NotifyIcon();
            try { trayIcon.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); }
            catch { trayIcon.Icon = SystemIcons.Application; }
            trayIcon.Text = TruncateTrayText("PrintHub Pro Desktop " + AppStorage.APP_VERSION + " (" + shopLabel + ")");
            trayIcon.ContextMenuStrip = menu;
            trayIcon.Visible = true;
            trayIcon.DoubleClick += delegate { ShowFromTray(); };
        }

        private static string TruncateTrayText(string text)
        {
            if (string.IsNullOrEmpty(text)) return "PrintHub Pro Desktop";
            return text.Length <= 63 ? text : text.Substring(0, 63);
        }

        private void ShowServerSettingsDialog()
        {
            Form dlg = new Form();
            dlg.SuspendLayout();
            dlg.AutoScaleDimensions = new SizeF(96F, 96F);
            dlg.AutoScaleMode = AutoScaleMode.Dpi;
            dlg.Text = "Server & Shop Settings (" + AppStorage.APP_VERSION + ")";
            dlg.Width = 460;
            dlg.Height = 270;
            dlg.StartPosition = FormStartPosition.CenterParent;
            dlg.FormBorderStyle = FormBorderStyle.FixedDialog;
            dlg.MaximizeBox = false;
            dlg.MinimizeBox = false;

            Label l1 = new Label { Text = "Shop Code:", Left = 18, Top = 22, Width = 135, Font = new Font("Segoe UI", 9, FontStyle.Bold) };
            TextBox tShop = new TextBox { Text = cfg.shopCode, Left = 160, Top = 19, Width = 265, CharacterCasing = CharacterCasing.Upper };
            Label l2 = new Label { Text = "Backend API URL:", Left = 18, Top = 62, Width = 135, Font = new Font("Segoe UI", 9, FontStyle.Bold) };
            TextBox tApi = new TextBox { Text = string.IsNullOrEmpty(cfg.apiUrl) ? AppStorage.DEFAULT_API_URL : cfg.apiUrl, Left = 160, Top = 59, Width = 265 };
            Label l3 = new Label { Text = "Web Portal URL:", Left = 18, Top = 102, Width = 135, Font = new Font("Segoe UI", 9, FontStyle.Bold) };
            TextBox tWeb = new TextBox { Text = string.IsNullOrEmpty(cfg.webUrl) ? AppStorage.DEFAULT_WEB_URL : cfg.webUrl, Left = 160, Top = 99, Width = 265 };

            Button bSave = new Button { Text = "Save & Reload App", Left = 160, Top = 152, Width = 165, Height = 34, BackColor = Color.FromArgb(79, 70, 229), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            bSave.Click += delegate
            {
                cfg.shopCode = tShop.Text.Trim().ToUpperInvariant();
                cfg.apiUrl = string.IsNullOrEmpty(tApi.Text.Trim()) ? AppStorage.DEFAULT_API_URL : tApi.Text.Trim().TrimEnd('/');
                cfg.webUrl = string.IsNullOrEmpty(tWeb.Text.Trim()) ? AppStorage.DEFAULT_WEB_URL : tWeb.Text.Trim().TrimEnd('/');
                AppStorage.SaveConfig(cfg);
                string shopLabel = string.IsNullOrEmpty(cfg.shopCode) ? "Connect Shop" : cfg.shopCode;
                trayIcon.Text = TruncateTrayText("PrintHub Pro Desktop " + AppStorage.APP_VERSION + " (" + shopLabel + ")");
                dlg.Close();
                if (webView != null && webView.CoreWebView2 != null)
                {
                    string reloadUrl = "http://127.0.0.1:" + activePort + "/?portal=agent&desktop=1&agentVersion=" + Uri.EscapeDataString(AppStorage.APP_VERSION);
                    if (!string.IsNullOrEmpty(cfg.shopCode)) reloadUrl += "&shop=" + Uri.EscapeDataString(cfg.shopCode);
                    webView.Source = new Uri(reloadUrl);
                }
            };
            dlg.Controls.AddRange(new Control[] { l1, tShop, l2, tApi, l3, tWeb, bSave });
            dlg.ResumeLayout(false);
            dlg.PerformLayout();
            dlg.ShowDialog(this);
        }

        private void InteractiveUpdateCheck()
        {
            ThreadPool.QueueUserWorkItem(delegate
            {
                UpdateInfoDto u = AppStorage.CheckCloudUpdate(cfg);
                this.BeginInvoke(new MethodInvoker(delegate
                {
                    if (!u.success)
                    {
                        MessageBox.Show("Update server unreachable: " + u.error, "OTA Update", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                        return;
                    }
                    if (!u.hasUpdate && !u.isBelowMinimum)
                    {
                        MessageBox.Show("You are running the latest version (" + AppStorage.APP_VERSION + ").", "Up to Date", MessageBoxButtons.OK, MessageBoxIcon.Information);
                        return;
                    }
                    string prompt = "New PrintHub Pro Desktop update available!\n\nInstalled: " + AppStorage.APP_VERSION + "\nLatest: " + u.currentVersion + "\n\n" + u.releaseNotes + "\n\nInstall update automatically now?";
                    if (MessageBox.Show(prompt, "OTA Software Update", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                    {
                        string err;
                        if (PerformSelfUpdate(u.downloadUrl, out err)) FullShutdown();
                        else MessageBox.Show("Update failed: " + err, "Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    }
                }));
            });
        }

        private void StartLocalWebAndHardwareServer()
        {
            ManualResetEvent readyEvt = new ManualResetEvent(false);
            bridgeThread = new Thread(delegate()
            {
                try
                {
                    for (int p = AppStorage.BRIDGE_PORT; p <= AppStorage.BRIDGE_PORT + 15; p++)
                    {
                        try
                        {
                            TcpListener listener = new TcpListener(IPAddress.Loopback, p);
                            listener.Start();
                            bridgeListener = listener;
                            activePort = p;
                            break;
                        }
                        catch { }
                    }
                    readyEvt.Set();
                    while (isRunning && bridgeListener != null)
                    {
                        TcpClient c = bridgeListener.AcceptTcpClient();
                        ThreadPool.QueueUserWorkItem(HandleHttpClient, c);
                    }
                }
                catch
                {
                    readyEvt.Set();
                }
            });
            bridgeThread.IsBackground = true;
            bridgeThread.Start();
            readyEvt.WaitOne(1500);
        }

        private void HandleHttpClient(object state)
        {
            TcpClient client = state as TcpClient;
            if (client == null) return;
            try
            {
                using (client)
                using (NetworkStream stream = client.GetStream())
                {
                    client.ReceiveTimeout = 10000;
                    client.SendTimeout = 10000;

                    MemoryStream reqBuf = new MemoryStream();
                    byte[] tmp = new byte[8192];
                    int headerEnd = -1;
                    int contentLength = 0;

                    while (true)
                    {
                        int n = stream.Read(tmp, 0, tmp.Length);
                        if (n <= 0) break;
                        reqBuf.Write(tmp, 0, n);

                        if (headerEnd < 0)
                        {
                            byte[] cur = reqBuf.ToArray();
                            headerEnd = FindHeaderEnd(cur);
                            if (headerEnd >= 0)
                            {
                                string hdrStr = Encoding.ASCII.GetString(cur, 0, headerEnd);
                                foreach (string ln in hdrStr.Split(new[] { "\r\n" }, StringSplitOptions.None))
                                {
                                    int col = ln.IndexOf(':');
                                    if (col > 0 && string.Equals(ln.Substring(0, col).Trim(), "Content-Length", StringComparison.OrdinalIgnoreCase))
                                    {
                                        int.TryParse(ln.Substring(col + 1).Trim(), out contentLength);
                                    }
                                }
                            }
                        }

                        if (headerEnd >= 0 && reqBuf.Length >= headerEnd + 4 + contentLength)
                        {
                            break;
                        }
                        if (reqBuf.Length > 25 * 1024 * 1024) break;
                    }

                    byte[] allBytes = reqBuf.ToArray();
                    if (headerEnd < 0) return;

                    string headerText = Encoding.ASCII.GetString(allBytes, 0, headerEnd);
                    byte[] bodyBytes = new byte[Math.Max(0, allBytes.Length - (headerEnd + 4))];
                    if (bodyBytes.Length > 0)
                    {
                        Buffer.BlockCopy(allBytes, headerEnd + 4, bodyBytes, 0, bodyBytes.Length);
                    }

                    string[] headerLines = headerText.Split(new[] { "\r\n" }, StringSplitOptions.None);
                    if (headerLines.Length == 0) return;
                    string[] reqLine = headerLines[0].Split(' ');
                    string method = reqLine.Length > 0 ? reqLine[0].ToUpperInvariant() : "GET";
                    string rawTarget = reqLine.Length > 1 ? reqLine[1] : "/";
                    int qIdx = rawTarget.IndexOf('?');
                    string pathOnly = qIdx >= 0 ? rawTarget.Substring(0, qIdx) : rawTarget;
                    string pathLower = pathOnly.ToLowerInvariant();

                    if (method == "OPTIONS")
                    {
                        WriteResponse(stream, 204, "No Content", "text/plain", new byte[0]);
                        return;
                    }

                    // 1. Proxy Backend /api/* & /downloads/* transparently
                    if (pathLower.StartsWith("/api/") || pathLower.StartsWith("/downloads/"))
                    {
                        ProxyToBackend(stream, method, rawTarget, headerLines, bodyBytes);
                        return;
                    }

                    // 2. Native Hardware, Window & Spooler Endpoints
                    if (pathLower == "/health" || pathLower == "/version" || pathLower == "/printers")
                    {
                        WriteJson(stream, 200, AppStorage.BuildHealthJson(cfg));
                        return;
                    }
                    if (pathLower == "/show" || pathLower.StartsWith("/window/"))
                    {
                        string action = pathLower == "/show" ? "show" : pathLower.Substring(8);
                        try { this.BeginInvoke(new MethodInvoker(delegate { HandleWindowAction(action); })); } catch { }
                        WriteJson(stream, 200, "{\"success\":true}");
                        return;
                    }
                    if (pathLower == "/print" && method == "POST")
                    {
                        JavaScriptSerializer js = new JavaScriptSerializer();
                        string bodyText = Encoding.UTF8.GetString(bodyBytes);
                        Dictionary<string, object> d = string.IsNullOrEmpty(bodyText) ? new Dictionary<string, object>() : js.Deserialize<Dictionary<string, object>>(bodyText);
                        string printerName = d != null && d.ContainsKey("printerName") && d["printerName"] != null ? d["printerName"].ToString() : AppStorage.GetDefaultPrinter();
                        string title = d != null && d.ContainsKey("title") && d["title"] != null ? d["title"].ToString() : "PrintHub Pro Test";
                        string text = d != null && d.ContainsKey("bodyText") && d["bodyText"] != null ? d["bodyText"].ToString() : "";
                        string err;
                        bool ok = SpoolRawTextSlip(printerName, title, text, out err);
                        WriteJson(stream, ok ? 200 : 400, js.Serialize(new { success = ok, error = err }));
                        return;
                    }
                    if (pathLower == "/spool-order" && method == "POST")
                    {
                        string bodyText = Encoding.UTF8.GetString(bodyBytes);
                        ThreadPool.QueueUserWorkItem(delegate { SpoolOrderJsonPayload(bodyText); });
                        WriteJson(stream, 200, "{\"success\":true}");
                        return;
                    }
                    if (pathLower == "/update/check")
                    {
                        WriteJson(stream, 200, new JavaScriptSerializer().Serialize(AppStorage.CheckCloudUpdate(cfg)));
                        return;
                    }
                    if (pathLower == "/update/install" && method == "POST")
                    {
                        JavaScriptSerializer js = new JavaScriptSerializer();
                        string bodyText = Encoding.UTF8.GetString(bodyBytes);
                        Dictionary<string, object> d = string.IsNullOrEmpty(bodyText) ? new Dictionary<string, object>() : js.Deserialize<Dictionary<string, object>>(bodyText);
                        string customDl = d != null && d.ContainsKey("downloadUrl") && d["downloadUrl"] != null ? d["downloadUrl"].ToString() : "";
                        UpdateInfoDto u = AppStorage.CheckCloudUpdate(cfg);
                        string dl = !string.IsNullOrEmpty(customDl) ? customDl : u.downloadUrl;
                        string err;
                        bool started = PerformSelfUpdate(dl, out err);
                        if (started)
                        {
                            WriteJson(stream, 200, "{\"success\":true,\"status\":\"UPDATING\"}");
                            ThreadPool.QueueUserWorkItem(delegate { Thread.Sleep(400); try { this.BeginInvoke(new MethodInvoker(FullShutdown)); } catch { } });
                        }
                        else
                        {
                            WriteJson(stream, 500, js.Serialize(new { success = false, error = err }));
                        }
                        return;
                    }

                    // 3. Bundled Offline/Standalone React Web UI Assets
                    ServeStaticWebAsset(stream, pathOnly);
                }
            }
            catch { }
        }

        private void ProxyToBackend(NetworkStream clientStream, string method, string rawTarget, string[] reqHeaders, byte[] bodyBytes)
        {
            string targetUrl = (string.IsNullOrEmpty(cfg.apiUrl) ? AppStorage.DEFAULT_API_URL : cfg.apiUrl.TrimEnd('/')) + rawTarget;
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(targetUrl);
            req.Method = method;
            req.KeepAlive = false;
            req.AllowAutoRedirect = true;

            foreach (string ln in reqHeaders)
            {
                int col = ln.IndexOf(':');
                if (col <= 0) continue;
                string k = ln.Substring(0, col).Trim();
                string v = ln.Substring(col + 1).Trim();
                string kl = k.ToLowerInvariant();
                if (kl == "content-type") req.ContentType = v;
                else if (kl == "authorization" || kl == "x-device-token" || kl == "x-agent-version" || kl == "accept")
                {
                    if (kl == "accept") req.Accept = v;
                    else req.Headers[k] = v;
                }
            }

            if (bodyBytes != null && bodyBytes.Length > 0 && method != "GET" && method != "HEAD")
            {
                req.ContentLength = bodyBytes.Length;
                using (Stream rs = req.GetRequestStream()) { rs.Write(bodyBytes, 0, bodyBytes.Length); }
            }

            HttpWebResponse resp = null;
            try
            {
                resp = (HttpWebResponse)req.GetResponse();
            }
            catch (WebException wex)
            {
                resp = wex.Response as HttpWebResponse;
                if (resp == null)
                {
                    WriteJson(clientStream, 502, "{\"success\":false,\"error\":\"Backend server offline\"}");
                    return;
                }
            }

            using (resp)
            using (Stream rs = resp.GetResponseStream())
            using (MemoryStream ms = new MemoryStream())
            {
                if (rs != null) rs.CopyTo(ms);
                string cType = string.IsNullOrEmpty(resp.ContentType) ? "application/octet-stream" : resp.ContentType;
                WriteResponse(clientStream, (int)resp.StatusCode, resp.StatusDescription, cType, ms.ToArray());
            }
        }

        private void ServeStaticWebAsset(NetworkStream stream, string reqPath)
        {
            string webRoot = Path.GetFullPath(AppStorage.GetWebRootDir());
            string rel = (reqPath ?? "/").TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
            if (string.IsNullOrEmpty(rel)) rel = "index.html";
            string full = Path.GetFullPath(Path.Combine(webRoot, rel));

            if (!full.StartsWith(webRoot, StringComparison.OrdinalIgnoreCase) || !File.Exists(full))
            {
                full = Path.Combine(webRoot, "index.html");
            }
            if (!File.Exists(full))
            {
                WriteJson(stream, 404, "{\"success\":false,\"error\":\"Web UI bundle missing\"}");
                return;
            }

            byte[] data = File.ReadAllBytes(full);
            string ext = Path.GetExtension(full).ToLowerInvariant();
            string mime = ext == ".html" ? "text/html; charset=utf-8"
                : ext == ".js" ? "application/javascript; charset=utf-8"
                : ext == ".css" ? "text/css; charset=utf-8"
                : ext == ".svg" ? "image/svg+xml"
                : ext == ".png" ? "image/png"
                : ext == ".json" ? "application/json"
                : "application/octet-stream";
            WriteResponse(stream, 200, "OK", mime, data);
        }

        private static bool IsConfiguredPrinter(string printerName)
        {
            return !string.IsNullOrEmpty(printerName)
                && printerName != "Choose a printer..."
                && printerName != "Not using this";
        }

        private void SpoolOrderJsonPayload(string json)
        {
            try
            {
                JavaScriptSerializer js = new JavaScriptSerializer();
                Dictionary<string, object> order = js.Deserialize<Dictionary<string, object>>(json);
                if (order == null) return;

                string orderNum = order.ContainsKey("orderNumber") && order["orderNumber"] != null ? order["orderNumber"].ToString() : "--";
                string custName = order.ContainsKey("customerName") && order["customerName"] != null ? order["customerName"].ToString() : "Customer";
                string bwPrinter = order.ContainsKey("bwPrinter") && order["bwPrinter"] != null ? order["bwPrinter"].ToString() : AppStorage.GetDefaultPrinter();
                string colorPrinter = order.ContainsKey("colorPrinter") && order["colorPrinter"] != null ? order["colorPrinter"].ToString() : bwPrinter;
                string duplexPrinter = order.ContainsKey("duplexPrinter") && order["duplexPrinter"] != null ? order["duplexPrinter"].ToString() : "";
                string a3Printer = order.ContainsKey("a3Printer") && order["a3Printer"] != null ? order["a3Printer"].ToString() : "";
                string photo4x6Printer = order.ContainsKey("photo4x6Printer") && order["photo4x6Printer"] != null ? order["photo4x6Printer"].ToString() : "";
                bool multiPrinter = order.ContainsKey("multiPrinter") && Convert.ToBoolean(order["multiPrinter"]);

                ArrayList items = order.ContainsKey("items") ? order["items"] as ArrayList : null;
                if (items == null || items.Count == 0) return;

                foreach (object itObj in items)
                {
                    Dictionary<string, object> it = itObj as Dictionary<string, object>;
                    if (it == null) continue;
                    string itemId = it.ContainsKey("id") && it["id"] != null ? it["id"].ToString() : "";
                    string fileName = it.ContainsKey("fileName") && it["fileName"] != null ? it["fileName"].ToString() : "Document.pdf";
                    string colorMode = it.ContainsKey("colorMode") && it["colorMode"] != null ? it["colorMode"].ToString().ToUpperInvariant() : "BW";
                    string paperSize = it.ContainsKey("paperSize") && it["paperSize"] != null ? it["paperSize"].ToString().ToUpperInvariant() : "A4";
                    bool isDuplex = it.ContainsKey("isDuplex") && it["isDuplex"] != null && Convert.ToBoolean(it["isDuplex"]);
                    int copies = it.ContainsKey("copies") && it["copies"] != null ? Convert.ToInt32(it["copies"]) : 1;

                    string targetPrinter = null;
                    if (paperSize == "PHOTO_4X6" && IsConfiguredPrinter(photo4x6Printer))
                    {
                        targetPrinter = photo4x6Printer;
                    }
                    else if (paperSize == "A3" && IsConfiguredPrinter(a3Printer))
                    {
                        targetPrinter = a3Printer;
                    }
                    else if (isDuplex && IsConfiguredPrinter(duplexPrinter))
                    {
                        targetPrinter = duplexPrinter;
                    }
                    else if (colorMode == "COLOR" && multiPrinter && IsConfiguredPrinter(colorPrinter))
                    {
                        targetPrinter = colorPrinter;
                    }
                    else if (IsConfiguredPrinter(bwPrinter))
                    {
                        targetPrinter = bwPrinter;
                    }

                    if (!IsConfiguredPrinter(targetPrinter))
                    {
                        targetPrinter = AppStorage.GetDefaultPrinter();
                    }

                    bool ok = TryDownloadAndPrintItem(itemId, fileName, targetPrinter, colorMode == "COLOR", copies, paperSize, isDuplex);
                    if (!ok && targetPrinter.IndexOf("Print to PDF", StringComparison.OrdinalIgnoreCase) < 0)
                    {
                        string dummyErr;
                        SpoolRawTextSlip(targetPrinter, "Order #" + orderNum, "Customer: " + custName + "\nFile: " + fileName + "\nCopies: " + copies + " (" + colorMode + ", " + paperSize + (isDuplex ? ", Duplex" : "") + ")", out dummyErr);
                    }
                }
            }
            catch { }
        }

        private bool TryDownloadAndPrintItem(string itemId, string fileName, string printerName, bool isColor, int copies, string paperSize, bool isDuplex)
        {
            if (string.IsNullOrEmpty(itemId)) return false;
            string ext = Path.GetExtension(fileName ?? "").ToLowerInvariant();
            if (string.IsNullOrEmpty(ext)) ext = ".pdf";
            string tempFile = Path.Combine(Path.GetTempPath(), "PrintHubSpool_" + itemId + "_" + DateTime.UtcNow.Ticks + ext);
            try
            {
                string dlUrl = (string.IsNullOrEmpty(cfg.apiUrl) ? AppStorage.DEFAULT_API_URL : cfg.apiUrl.TrimEnd('/'))
                    + "/api/v1/public/agent/items/" + Uri.EscapeDataString(itemId) + "/download";
                using (WebClient wc = new WebClient()) { wc.DownloadFile(dlUrl, tempFile); }
                if (!File.Exists(tempFile) || new FileInfo(tempFile).Length < 32) return false;

                if (ext == ".jpg" || ext == ".jpeg" || ext == ".png" || ext == ".bmp" || ext == ".gif")
                {
                    using (Image img = Image.FromFile(tempFile))
                    using (PrintDocument pd = new PrintDocument())
                    {
                        pd.PrinterSettings.PrinterName = printerName;
                        if (!pd.PrinterSettings.IsValid) return false;
                        pd.DocumentName = fileName;
                        pd.PrinterSettings.Copies = (short)Math.Max(1, Math.Min(99, copies));
                        pd.DefaultPageSettings.Color = isColor;
                        if (isDuplex && pd.PrinterSettings.CanDuplex)
                        {
                            pd.PrinterSettings.Duplex = Duplex.Vertical;
                        }
                        if (!string.IsNullOrEmpty(paperSize))
                        {
                            foreach (PaperSize ps in pd.PrinterSettings.PaperSizes)
                            {
                                string pName = (ps.PaperName ?? "").ToUpperInvariant();
                                if ((paperSize == "A3" && pName.Contains("A3")) ||
                                    (paperSize == "PHOTO_4X6" && (pName.Contains("4X6") || pName.Contains("4 X 6") || pName.Contains("10X15"))) ||
                                    (paperSize == "LEGAL" && pName.Contains("LEGAL")))
                                {
                                    pd.DefaultPageSettings.PaperSize = ps;
                                    break;
                                }
                            }
                        }
                        pd.PrintPage += delegate(object s, PrintPageEventArgs ev)
                        {
                            Rectangle bounds = ev.MarginBounds;
                            float ratio = Math.Min((float)bounds.Width / img.Width, (float)bounds.Height / img.Height);
                            ev.Graphics.DrawImage(img, bounds.Left, bounds.Top, (int)(img.Width * ratio), (int)(img.Height * ratio));
                        };
                        pd.Print();
                        return true;
                    }
                }
                else
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo
                        {
                            FileName = tempFile,
                            Verb = "printto",
                            Arguments = "\"" + printerName + "\"",
                            CreateNoWindow = true,
                            WindowStyle = ProcessWindowStyle.Hidden,
                            UseShellExecute = true
                        };
                        Process pr = Process.Start(psi);
                        if (pr != null) pr.WaitForExit(8000);
                        return true;
                    }
                    catch { return false; }
                }
            }
            catch { return false; }
            finally
            {
                try { if (File.Exists(tempFile)) File.Delete(tempFile); } catch { }
            }
        }

        private bool SpoolRawTextSlip(string printerName, string title, string bodyText, out string errorMsg)
        {
            errorMsg = "";
            try
            {
                using (PrintDocument pd = new PrintDocument())
                {
                    if (!string.IsNullOrEmpty(printerName) && printerName != "Choose a printer...")
                    {
                        pd.PrinterSettings.PrinterName = printerName;
                    }
                    if (!pd.PrinterSettings.IsValid)
                    {
                        errorMsg = "Printer not found: " + printerName;
                        return false;
                    }
                    pd.DocumentName = title;
                    pd.PrintPage += delegate(object sender, PrintPageEventArgs ev)
                    {
                        using (Font f1 = new Font("Segoe UI", 12, FontStyle.Bold))
                        using (Font f2 = new Font("Consolas", 9.5F))
                        {
                            ev.Graphics.DrawString(title, f1, Brushes.Black, 40, 40);
                            ev.Graphics.DrawString(string.IsNullOrEmpty(bodyText) ? ("Printer: " + pd.PrinterSettings.PrinterName) : bodyText, f2, Brushes.Black, 40, 75);
                        }
                    };
                    pd.Print();
                    return true;
                }
            }
            catch (Exception ex)
            {
                errorMsg = ex.Message;
                return false;
            }
        }

        private bool PerformSelfUpdate(string rawUrl, out string errorMsg)
        {
            errorMsg = "";
            try
            {
                string u = string.IsNullOrEmpty(rawUrl) ? "/downloads/PrintAgent.exe" : rawUrl.Trim();
                if (!u.StartsWith("http://", StringComparison.OrdinalIgnoreCase) && !u.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                {
                    u = (string.IsNullOrEmpty(cfg.apiUrl) ? AppStorage.DEFAULT_API_URL : cfg.apiUrl.TrimEnd('/')) + (u.StartsWith("/") ? u : "/" + u);
                }

                bool isSetup = u.IndexOf("Setup", StringComparison.OrdinalIgnoreCase) >= 0;
                string tempExe = Path.Combine(Path.GetTempPath(), isSetup ? "PrintAgent-Setup-ota.exe" : "PrintAgent-ota.exe");
                using (WebClient wc = new WebClient()) { wc.DownloadFile(u, tempExe); }

                FileInfo fi = new FileInfo(tempExe);
                if (!fi.Exists || fi.Length < 4096) { errorMsg = "Invalid update package."; return false; }
                using (FileStream fs = File.OpenRead(tempExe))
                {
                    if (fs.ReadByte() != 0x4D || fs.ReadByte() != 0x5A) { errorMsg = "Not a valid Windows EXE."; return false; }
                }

                string batPath = Path.Combine(Path.GetTempPath(), "PrintHubPro-ota.bat");
                StringBuilder bat = new StringBuilder();
                bat.AppendLine("@echo off");
                bat.AppendLine("timeout /t 2 /nobreak >nul");
                if (isSetup)
                {
                    bat.AppendLine("start \"\" /wait \"" + tempExe + "\" --silent");
                    bat.AppendLine("del /q \"" + tempExe + "\" >nul 2>&1");
                }
                else
                {
                    bat.AppendLine("copy /y \"" + tempExe + "\" \"" + Application.ExecutablePath + "\" >nul 2>&1");
                    bat.AppendLine("del /q \"" + tempExe + "\" >nul 2>&1");
                    bat.AppendLine("start \"\" \"" + Application.ExecutablePath + "\" --updated");
                }
                bat.AppendLine("del \"%~f0\"");
                File.WriteAllText(batPath, bat.ToString(), Encoding.ASCII);

                Process.Start(new ProcessStartInfo { FileName = batPath, CreateNoWindow = true, UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden });
                return true;
            }
            catch (Exception ex)
            {
                errorMsg = ex.Message;
                return false;
            }
        }

        private static int FindHeaderEnd(byte[] buf)
        {
            for (int i = 0; i <= buf.Length - 4; i++)
            {
                if (buf[i] == 13 && buf[i + 1] == 10 && buf[i + 2] == 13 && buf[i + 3] == 10) return i;
            }
            return -1;
        }

        private void WriteJson(NetworkStream stream, int statusCode, string json)
        {
            WriteResponse(stream, statusCode, statusCode == 200 ? "OK" : "Error", "application/json; charset=utf-8", Encoding.UTF8.GetBytes(json ?? "{}"));
        }

        private void WriteResponse(NetworkStream stream, int code, string statusText, string contentType, byte[] body)
        {
            StringBuilder sb = new StringBuilder();
            sb.Append("HTTP/1.1 " + code + " " + (string.IsNullOrEmpty(statusText) ? "OK" : statusText) + "\r\n");
            sb.Append("Content-Type: " + contentType + "\r\n");
            sb.Append("Content-Length: " + (body != null ? body.Length : 0) + "\r\n");
            sb.Append("Access-Control-Allow-Origin: *\r\n");
            sb.Append("Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS\r\n");
            sb.Append("Access-Control-Allow-Headers: Content-Type, Authorization, X-Device-Token, X-Agent-Version\r\n");
            sb.Append("Access-Control-Allow-Private-Network: true\r\n");
            sb.Append("Connection: close\r\n\r\n");
            byte[] h = Encoding.ASCII.GetBytes(sb.ToString());
            stream.Write(h, 0, h.Length);
            if (body != null && body.Length > 0) stream.Write(body, 0, body.Length);
            stream.Flush();
        }

        private void FullShutdown()
        {
            allowFullExit = true;
            isRunning = false;
            try { if (bridgeListener != null) bridgeListener.Stop(); } catch { }
            if (trayIcon != null) { trayIcon.Visible = false; trayIcon.Dispose(); }
            Application.Exit();
        }
    }

    static class Program
    {
        [DllImport("kernel32.dll")]
        private static extern bool AttachConsole(int dwProcessId);

        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [DllImport("user32.dll")]
        private static extern IntPtr SetProcessDpiAwarenessContext(IntPtr dpiFlag);

        private static void EnableHighDpi()
        {
            try
            {
                if (SetProcessDpiAwarenessContext(new IntPtr(-4)) == IntPtr.Zero)
                {
                    SetProcessDPIAware();
                }
            }
            catch
            {
                try { SetProcessDPIAware(); } catch { }
            }
        }

        private static Mutex appMutex;

        [STAThread]
        static void Main(string[] args)
        {
            EnableHighDpi();
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)(3072 | 768 | 192);
            bool startTray = false;
            bool justUpdated = false;

            if (args != null && args.Length > 0)
            {
                for (int i = 0; i < args.Length; i++)
                {
                    string a = (args[i] ?? "").Trim().ToLowerInvariant();
                    if (a == "--version" || a == "-v")
                    {
                        try { AttachConsole(-1); } catch { }
                        Console.WriteLine("PrintHub Pro Desktop Software " + AppStorage.APP_VERSION + " (" + AppStorage.CHANNEL + ")");
                        return;
                    }
                    if (a == "--diagnose-json")
                    {
                        try { AttachConsole(-1); } catch { }
                        Console.WriteLine(AppStorage.BuildHealthJson(AppStorage.LoadConfig()));
                        return;
                    }
                    if (a == "--check-update")
                    {
                        try { AttachConsole(-1); } catch { }
                        Console.WriteLine(new JavaScriptSerializer().Serialize(AppStorage.CheckCloudUpdate(AppStorage.LoadConfig())));
                        return;
                    }
                    if (a == "--tray") startTray = true;
                    if (a == "--updated") justUpdated = true;
                }
            }

            if (justUpdated) Thread.Sleep(1500);

            bool isNew;
            appMutex = new Mutex(true, "PrintHubPro_Desktop_WebView2_Mutex_v3", out isNew);
            if (!isNew)
            {
                try
                {
                    using (WebClient wc = new WebClient())
                    {
                        wc.DownloadString("http://127.0.0.1:" + AppStorage.BRIDGE_PORT + "/show");
                    }
                }
                catch
                {
                    MessageBox.Show("PrintHub Pro Desktop is already running in System Tray.", "Already Running", MessageBoxButtons.OK, MessageBoxIcon.Information);
                }
                return;
            }

            RuntimeExtractor.PrepareRuntime();
            LaunchWebViewHost(startTray, justUpdated);
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        private static void LaunchWebViewHost(bool startTray, bool justUpdated)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new DesktopWebViewForm(startTray, justUpdated));
        }
    }
}
