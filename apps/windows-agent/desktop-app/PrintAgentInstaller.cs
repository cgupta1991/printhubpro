using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Printing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("PrintHub Pro Windows Setup Installer")]
[assembly: AssemblyDescription("Official Windows Installer Wizard for PrintHub Pro Desktop Software")]
[assembly: AssemblyCompany("PrintHub Pro")]
[assembly: AssemblyProduct("PrintHub Pro Setup")]
[assembly: AssemblyVersion("3.8.0.0")]
[assembly: AssemblyFileVersion("3.8.0.0")]

namespace PrintHubSetup
{
    public class SetupWizardForm : Form
    {
        public const string SETUP_VERSION = "v3.8.0";
        public const string DEFAULT_API_URL = "https://printhub.growwia.com";
        public const string DEFAULT_WEB_URL = "https://printhub.growwia.com";
        public const string REG_UNINSTALL = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\PrintHubPro";
        public const string REG_RUN = @"Software\Microsoft\Windows\CurrentVersion\Run";

        private int step = 1;
        private Panel sideBanner;
        private Panel step1Panel;
        private Panel step2Panel;
        private Panel step3Panel;
        private Panel footerPanel;

        private TextBox txtInstallDir;
        private TextBox txtShopCode;
        private CheckBox chkDesktopShortcut;
        private CheckBox chkStartMenu;
        private CheckBox chkAutoStart;

        private ProgressBar pbInstall;
        private Label lblInstallStatus;
        private CheckBox chkLaunchAfter;

        private Button btnBack;
        private Button btnNext;
        private Button btnCancel;

        private readonly Color C_NAVY = Color.FromArgb(24, 24, 31);
        private readonly Color C_EMERALD = Color.FromArgb(16, 185, 129);
        private readonly Color C_INDIGO = Color.FromArgb(244, 63, 94);

        public SetupWizardForm()
        {
            BuildUi();
            PreloadExistingConfig();
            ShowStep(1);
        }

        private void PreloadExistingConfig()
        {
            try
            {
                string cfgPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro", "config.json");
                if (File.Exists(cfgPath))
                {
                    Dictionary<string, object> existing = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(cfgPath, Encoding.UTF8));
                    if (existing != null && existing.ContainsKey("shopCode") && existing["shopCode"] != null)
                    {
                        string sc = existing["shopCode"].ToString().Trim().ToUpperInvariant();
                        if (!string.IsNullOrEmpty(sc)) txtShopCode.Text = sc;
                    }
                }
                RegistryKey rkUn = Registry.CurrentUser.OpenSubKey(REG_UNINSTALL, false);
                if (rkUn != null)
                {
                    object loc = rkUn.GetValue("InstallLocation");
                    if (loc != null && !string.IsNullOrEmpty(loc.ToString().Trim()))
                    {
                        txtInstallDir.Text = loc.ToString().Trim();
                    }
                    rkUn.Close();
                }
            }
            catch { }
        }

        private void BuildUi()
        {
            this.SuspendLayout();
            this.AutoScaleDimensions = new SizeF(96F, 96F);
            this.AutoScaleMode = AutoScaleMode.Dpi;
            this.Text = "PrintHub Pro Desktop Setup (" + SETUP_VERSION + ")";
            this.Size = new Size(640, 460);
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.MinimizeBox = false;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.White;
            this.Font = new Font("Segoe UI", 9.5F);
            try { this.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            // Left Branded Installer Banner
            sideBanner = new Panel { Dock = DockStyle.Left, Width = 185, BackColor = C_NAVY, Padding = new Padding(16) };
            PictureBox pic = new PictureBox { Location = new Point(20, 24), Size = new Size(54, 54), SizeMode = PictureBoxSizeMode.Zoom };
            try { pic.Image = Icon.ExtractAssociatedIcon(Application.ExecutablePath).ToBitmap(); } catch { }
            Label lBrand = new Label { Text = "PrintHub\nPro", ForeColor = Color.White, Font = new Font("Segoe UI", 16F, FontStyle.Bold), Location = new Point(20, 92), AutoSize = true };
            Label lVer = new Label { Text = "PC Software\nSetup " + SETUP_VERSION, ForeColor = Color.FromArgb(165, 180, 252), Font = new Font("Consolas", 9F, FontStyle.Bold), Location = new Point(20, 158), AutoSize = true };
            Label lInfo = new Label { Text = "Windows 10 / 11\n64-bit Edition\nStandalone App", ForeColor = Color.FromArgb(148, 163, 184), Font = new Font("Segoe UI", 8.5F), Location = new Point(20, 315), AutoSize = true };
            sideBanner.Controls.AddRange(new Control[] { pic, lBrand, lVer, lInfo });

            // Footer Buttons
            footerPanel = new Panel { Dock = DockStyle.Bottom, Height = 56, BackColor = Color.FromArgb(248, 250, 252) };
            Panel divider = new Panel { Dock = DockStyle.Top, Height = 1, BackColor = Color.FromArgb(226, 232, 240) };
            btnBack = MakeBtn("< Back", Color.White, C_NAVY, 195, 12, 95, 32);
            btnBack.Click += delegate { if (step == 2) ShowStep(1); };
            btnNext = MakeBtn("Next >", C_INDIGO, Color.White, 298, 12, 130, 32);
            btnNext.Click += delegate { OnNextClicked(); };
            btnCancel = MakeBtn("Cancel", Color.FromArgb(226, 232, 240), C_NAVY, 520, 12, 90, 32);
            btnCancel.Click += delegate { this.Close(); };
            footerPanel.Controls.AddRange(new Control[] { divider, btnBack, btnNext, btnCancel });

            // Main Container
            Panel container = new Panel { Dock = DockStyle.Fill, Padding = new Padding(22) };

            // STEP 1: Welcome
            step1Panel = new Panel { Dock = DockStyle.Fill };
            Label s1Title = new Label { Text = "Welcome to PrintHub Pro Setup", Font = new Font("Segoe UI", 14.5F, FontStyle.Bold), ForeColor = C_NAVY, Location = new Point(18, 20), AutoSize = true };
            Label s1Sub = new Label
            {
                Text = "This wizard will install PrintHub Pro Desktop Software (" + SETUP_VERSION + ") directly on your Windows PC.\n\nIncluded Native Modules:\n  • Standalone Windows Desktop Application (Zero Browser Required)\n  • Automatic Background Print Spooler for PDF & Photos\n  • Real-Time USB & LAN Printer Auto-Discovery\n  • Audio Soundbox Alerts & System Tray Daemon\n  • Built-in OTA Software Auto-Updater",
                Font = new Font("Segoe UI", 9.5F),
                ForeColor = Color.FromArgb(51, 65, 85),
                Location = new Point(18, 62),
                Size = new Size(395, 220)
            };
            step1Panel.Controls.AddRange(new Control[] { s1Title, s1Sub });

            // STEP 2: Destination & Shop Link
            step2Panel = new Panel { Dock = DockStyle.Fill, Visible = false };
            Label s2Title = new Label { Text = "Installation Folder & Shop Setup", Font = new Font("Segoe UI", 12.5F, FontStyle.Bold), ForeColor = C_NAVY, Location = new Point(18, 16), AutoSize = true };

            string defaultDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro");
            Label lDir = new Label { Text = "Install Folder:", Location = new Point(18, 56), AutoSize = true, Font = new Font("Segoe UI", 8.8F, FontStyle.Bold) };
            txtInstallDir = new TextBox { Text = defaultDir, Location = new Point(18, 76), Width = 315 };
            Button bBrowse = MakeBtn("...", Color.FromArgb(226, 232, 240), C_NAVY, 340, 75, 45, 25);
            bBrowse.Click += delegate
            {
                using (FolderBrowserDialog fbd = new FolderBrowserDialog())
                {
                    fbd.SelectedPath = txtInstallDir.Text;
                    if (fbd.ShowDialog() == DialogResult.OK) txtInstallDir.Text = fbd.SelectedPath;
                }
            };

            Label lShop = new Label { Text = "Your Shop Code (Required):", Location = new Point(18, 114), AutoSize = true, Font = new Font("Segoe UI", 8.8F, FontStyle.Bold) };
            txtShopCode = new TextBox { Text = "", Location = new Point(18, 135), Width = 367, Font = new Font("Consolas", 10F, FontStyle.Bold), CharacterCasing = CharacterCasing.Upper };
            Label lShopHint = new Label
            {
                Text = "Enter your unique Shop Code from your PrintHub Pro dashboard (e.g. SH-1024).",
                Location = new Point(18, 162),
                Size = new Size(367, 20),
                Font = new Font("Segoe UI", 8F),
                ForeColor = Color.FromArgb(100, 116, 139)
            };

            Label lServerInfo = new Label
            {
                Text = "Cloud Server: " + DEFAULT_API_URL + " (Pre-configured automatically)",
                Location = new Point(18, 186),
                Size = new Size(367, 20),
                Font = new Font("Segoe UI", 8.2F, FontStyle.Bold),
                ForeColor = Color.FromArgb(15, 118, 110)
            };

            chkDesktopShortcut = new CheckBox { Text = "Create Desktop Shortcut (PrintHub Pro)", Checked = true, Location = new Point(18, 224), AutoSize = true };
            chkStartMenu = new CheckBox { Text = "Add to Windows Start Menu Programs", Checked = true, Location = new Point(18, 250), AutoSize = true };
            chkAutoStart = new CheckBox { Text = "Start automatically when Windows boots", Checked = true, Location = new Point(18, 276), AutoSize = true };

            step2Panel.Controls.AddRange(new Control[] {
                s2Title, lDir, txtInstallDir, bBrowse, lShop, txtShopCode, lShopHint, lServerInfo,
                chkDesktopShortcut, chkStartMenu, chkAutoStart
            });

            // STEP 3: Progress & Finish
            step3Panel = new Panel { Dock = DockStyle.Fill, Visible = false };
            Label s3Title = new Label { Text = "Installing PrintHub Pro Desktop...", Font = new Font("Segoe UI", 13F, FontStyle.Bold), ForeColor = C_NAVY, Location = new Point(18, 26), AutoSize = true };
            pbInstall = new ProgressBar { Location = new Point(18, 76), Size = new Size(375, 24), Minimum = 0, Maximum = 100 };
            lblInstallStatus = new Label { Text = "Preparing installation...", Location = new Point(18, 114), Size = new Size(375, 65), ForeColor = Color.FromArgb(51, 65, 85) };
            chkLaunchAfter = new CheckBox { Text = "Launch PrintHub Pro Desktop Software now", Checked = true, Visible = false, Location = new Point(18, 195), AutoSize = true, Font = new Font("Segoe UI", 9.5F, FontStyle.Bold) };
            step3Panel.Controls.AddRange(new Control[] { s3Title, pbInstall, lblInstallStatus, chkLaunchAfter });

            container.Controls.AddRange(new Control[] { step1Panel, step2Panel, step3Panel });

            this.Controls.Add(container);
            this.Controls.Add(footerPanel);
            this.Controls.Add(sideBanner);
            this.ResumeLayout(false);
            this.PerformLayout();
        }

        private Button MakeBtn(string text, Color bg, Color fg, int x, int y, int w, int h)
        {
            Button b = new Button();
            b.Text = text;
            b.BackColor = bg;
            b.ForeColor = fg;
            b.FlatStyle = FlatStyle.Flat;
            b.FlatAppearance.BorderSize = 0;
            b.Font = new Font("Segoe UI", 9F, FontStyle.Bold);
            b.SetBounds(x, y, w, h);
            b.Cursor = Cursors.Hand;
            return b;
        }

        private void ShowStep(int s)
        {
            step = s;
            step1Panel.Visible = (s == 1);
            step2Panel.Visible = (s == 2);
            step3Panel.Visible = (s == 3);
            btnBack.Visible = (s == 2);
            if (s == 1) btnNext.Text = "Next >";
            else if (s == 2) btnNext.Text = "Install Software";
        }

        private void OnNextClicked()
        {
            if (step == 1)
            {
                ShowStep(2);
            }
            else if (step == 2)
            {
                string enteredCode = (txtShopCode.Text ?? "").Trim().ToUpperInvariant();
                if (string.IsNullOrEmpty(enteredCode))
                {
                    MessageBox.Show(
                        "Please enter your Shop Code before installing.\nYou can find your unique Shop Code in your PrintHub Pro dashboard.",
                        "Shop Code Required",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Warning
                    );
                    txtShopCode.Focus();
                    return;
                }
                ShowStep(3);
                btnNext.Enabled = false;
                btnCancel.Enabled = false;
                RunInstallationAsync();
            }
            else if (step == 3)
            {
                if (chkLaunchAfter.Checked)
                {
                    string exePath = Path.Combine(txtInstallDir.Text.Trim(), "PrintHubAgent.exe");
                    if (File.Exists(exePath))
                    {
                        Process.Start(new ProcessStartInfo { FileName = exePath, WorkingDirectory = txtInstallDir.Text.Trim(), UseShellExecute = true });
                    }
                }
                this.Close();
            }
        }

        private void RunInstallationAsync()
        {
            string targetDir = txtInstallDir.Text.Trim();
            string shopCode = txtShopCode.Text.Trim().ToUpperInvariant();
            string apiUrl = DEFAULT_API_URL;
            string webUrl = DEFAULT_WEB_URL;
            bool makeDesktop = chkDesktopShortcut.Checked;
            bool makeMenu = chkStartMenu.Checked;
            bool autoStart = chkAutoStart.Checked;

            ThreadPool.QueueUserWorkItem(delegate
            {
                try
                {
                    UpdateProgress(15, "Stopping any older PrintHub Pro instance...");
                    Program.PerformInstallation(targetDir, shopCode, apiUrl, webUrl, makeDesktop, makeMenu, autoStart, delegate(int pct, string msg)
                    {
                        UpdateProgress(pct, msg);
                    });

                    this.BeginInvoke(new MethodInvoker(delegate
                    {
                        pbInstall.Value = 100;
                        lblInstallStatus.Text = "Installation completed cleanly!\nInstalled to: " + targetDir + "\nAdded Desktop & Start Menu shortcuts and Windows Apps registration.";
                        chkLaunchAfter.Visible = true;
                        btnNext.Text = "Finish";
                        btnNext.BackColor = C_EMERALD;
                        btnNext.Enabled = true;
                        btnCancel.Visible = false;
                    }));
                }
                catch (Exception ex)
                {
                    this.BeginInvoke(new MethodInvoker(delegate
                    {
                        lblInstallStatus.Text = "Installation Error:\n" + ex.Message;
                        btnCancel.Enabled = true;
                    }));
                }
            });
        }

        private void UpdateProgress(int pct, string msg)
        {
            this.BeginInvoke(new MethodInvoker(delegate
            {
                pbInstall.Value = Math.Max(0, Math.Min(100, pct));
                lblInstallStatus.Text = msg;
            }));
        }
    }

    static class Program
    {
        public const string AGENT_VERSION = "v3.8.0";
        public const string CHANNEL = "STABLE";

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

        [STAThread]
        static void Main(string[] args)
        {
            EnableHighDpi();
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)(3072 | 768 | 192);

            if (args != null && args.Length > 0)
            {
                bool silentMode = false;
                bool noLaunch = false;
                for (int i = 0; i < args.Length; i++)
                {
                    string a = (args[i] ?? "").Trim().ToLowerInvariant();
                    if (a == "--version" || a == "-v")
                    {
                        try { AttachConsole(-1); } catch { }
                        Console.WriteLine("PrintHub Pro Windows Setup Installer " + AGENT_VERSION + " (" + CHANNEL + ")");
                        return;
                    }
                    if (a == "--diagnose-json")
                    {
                        try { AttachConsole(-1); } catch { }
                        Console.WriteLine(BuildDiagnosticsJson());
                        return;
                    }
                    if (a == "--check-update")
                    {
                        try { AttachConsole(-1); } catch { }
                        Console.WriteLine(CheckUpdateRawJson());
                        return;
                    }
                    if (a == "--silent") silentMode = true;
                    if (a == "--no-launch") noLaunch = true;
                    if (a == "--uninstall")
                    {
                        PerformUninstall();
                        return;
                    }
                }
                if (silentMode)
                {
                    string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro");
                    PerformInstallation(dir, null, SetupWizardForm.DEFAULT_API_URL, SetupWizardForm.DEFAULT_WEB_URL, true, true, true, null);
                    string exe = Path.Combine(dir, "PrintHubAgent.exe");
                    if (!noLaunch && File.Exists(exe)) Process.Start(new ProcessStartInfo { FileName = exe, Arguments = "--updated", UseShellExecute = true });
                    return;
                }
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupWizardForm());
        }

        public static void PerformInstallation(
            string installDir,
            string shopCode,
            string apiUrl,
            string webUrl,
            bool makeDesktop,
            bool makeStartMenu,
            bool enableAutoStart,
            Action<int, string> reportProgress)
        {
            if (reportProgress != null) reportProgress(20, "Closing running PrintHub processes...");
            foreach (string procName in new[] { "PrintHubAgent", "PrintAgent", "PrintAgent-v3.6-Setup", "PrintAgent-Setup" })
            {
                try
                {
                    foreach (Process p in Process.GetProcessesByName(procName))
                    {
                        if (p.Id != Process.GetCurrentProcess().Id)
                        {
                            try { p.Kill(); p.WaitForExit(3000); } catch { }
                        }
                    }
                }
                catch { }
            }
            // Terminate any child WebView2 host processes locking files inside installDir\runtime
            try
            {
                string fullInstallDir = Path.GetFullPath(installDir);
                foreach (Process p in Process.GetProcessesByName("msedgewebview2"))
                {
                    try
                    {
                        string mod = p.MainModule != null ? p.MainModule.FileName : "";
                        if (!string.IsNullOrEmpty(mod) && mod.IndexOf(fullInstallDir, StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            p.Kill();
                            p.WaitForExit(2000);
                        }
                    }
                    catch { }
                }
            }
            catch { }
            try
            {
                RegistryKey rkOld = Registry.CurrentUser.OpenSubKey(SetupWizardForm.REG_RUN, true);
                if (rkOld != null) { rkOld.DeleteValue("PrintHubAgent", false); rkOld.Close(); }
            }
            catch { }

            Thread.Sleep(350);
            if (!Directory.Exists(installDir)) Directory.CreateDirectory(installDir);

            // Clean up older extracted runtime directories so disk stays tidy on upgrades
            try
            {
                string rtRoot = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro", "runtime");
                if (Directory.Exists(rtRoot))
                {
                    foreach (string sub in Directory.GetDirectories(rtRoot))
                    {
                        string leaf = Path.GetFileName(sub);
                        if (!string.Equals(leaf, AGENT_VERSION, StringComparison.OrdinalIgnoreCase))
                        {
                            try { Directory.Delete(sub, true); } catch { }
                        }
                    }
                }
            }
            catch { }

            if (reportProgress != null) reportProgress(45, "Extracting PrintHubAgent.exe desktop application...");
            string targetExe = Path.Combine(installDir, "PrintHubAgent.exe");
            Assembly asm = Assembly.GetExecutingAssembly();
            byte[] payloadBytes;
            using (Stream resStream = asm.GetManifestResourceStream("PrintHubAgent.exe"))
            {
                if (resStream == null)
                {
                    throw new Exception("Embedded PrintHubAgent.exe payload missing in installer.");
                }
                using (MemoryStream ms = new MemoryStream())
                {
                    resStream.CopyTo(ms);
                    payloadBytes = ms.ToArray();
                }
            }
            Exception lastEx = null;
            bool wroteExe = false;
            for (int attempt = 0; attempt < 5; attempt++)
            {
                try
                {
                    File.WriteAllBytes(targetExe, payloadBytes);
                    wroteExe = true;
                    break;
                }
                catch (Exception ex)
                {
                    lastEx = ex;
                    Thread.Sleep(500);
                }
            }
            if (!wroteExe && lastEx != null) throw lastEx;

            // Copy Setup EXE itself as Uninstall.exe inside install folder
            string uninstExe = Path.Combine(installDir, "Uninstall.exe");
            try
            {
                if (!string.Equals(Application.ExecutablePath, uninstExe, StringComparison.OrdinalIgnoreCase))
                {
                    File.Copy(Application.ExecutablePath, uninstExe, true);
                }
            }
            catch { }

            if (reportProgress != null) reportProgress(68, "Saving persistent desktop configuration...");
            string cfgDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro");
            if (!Directory.Exists(cfgDir)) Directory.CreateDirectory(cfgDir);
            string cfgPath = Path.Combine(cfgDir, "config.json");
            Dictionary<string, object> cfgMap = new Dictionary<string, object>();
            if (File.Exists(cfgPath))
            {
                try
                {
                    Dictionary<string, object> existing = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(cfgPath, Encoding.UTF8));
                    if (existing != null) cfgMap = existing;
                }
                catch { }
            }
            if (!string.IsNullOrEmpty(shopCode))
            {
                cfgMap["shopCode"] = shopCode.Trim().ToUpperInvariant();
            }
            else if (!cfgMap.ContainsKey("shopCode") || cfgMap["shopCode"] == null)
            {
                cfgMap["shopCode"] = "";
            }
            if (!cfgMap.ContainsKey("apiUrl") || cfgMap["apiUrl"] == null || string.IsNullOrEmpty(cfgMap["apiUrl"].ToString()))
            {
                cfgMap["apiUrl"] = string.IsNullOrEmpty(apiUrl) ? SetupWizardForm.DEFAULT_API_URL : apiUrl.Trim().TrimEnd('/');
            }
            if (!cfgMap.ContainsKey("webUrl") || cfgMap["webUrl"] == null || string.IsNullOrEmpty(cfgMap["webUrl"].ToString()))
            {
                cfgMap["webUrl"] = string.IsNullOrEmpty(webUrl) ? SetupWizardForm.DEFAULT_WEB_URL : webUrl.Trim().TrimEnd('/');
            }
            if (!cfgMap.ContainsKey("autoPrintEnabled")) cfgMap["autoPrintEnabled"] = true;
            if (!cfgMap.ContainsKey("paidApproval")) cfgMap["paidApproval"] = true;
            if (!cfgMap.ContainsKey("soundBoxEnabled")) cfgMap["soundBoxEnabled"] = true;
            File.WriteAllText(cfgPath, new JavaScriptSerializer().Serialize(cfgMap), Encoding.UTF8);

            if (reportProgress != null) reportProgress(82, "Creating Desktop & Windows Start Menu shortcuts...");
            if (makeDesktop)
            {
                string desktopLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "PrintHub Pro.lnk");
                CreateShortcut(desktopLnk, targetExe, "", installDir, "PrintHub Pro Desktop Software (" + AGENT_VERSION + ")");
            }
            if (makeStartMenu)
            {
                string menuDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "PrintHub Pro");
                if (!Directory.Exists(menuDir)) Directory.CreateDirectory(menuDir);
                CreateShortcut(Path.Combine(menuDir, "PrintHub Pro.lnk"), targetExe, "", installDir, "Launch PrintHub Pro Desktop Software");
                CreateShortcut(Path.Combine(menuDir, "Uninstall PrintHub Pro.lnk"), uninstExe, "--uninstall", installDir, "Uninstall PrintHub Pro");
            }

            if (reportProgress != null) reportProgress(92, "Registering Windows Apps & Auto-Start...");
            try
            {
                RegistryKey rkRun = Registry.CurrentUser.OpenSubKey(SetupWizardForm.REG_RUN, true);
                if (rkRun != null)
                {
                    if (enableAutoStart) rkRun.SetValue("PrintHubPro", "\"" + targetExe + "\" --tray");
                    else rkRun.DeleteValue("PrintHubPro", false);
                    rkRun.Close();
                }
            }
            catch { }

            try
            {
                RegistryKey rkUn = Registry.CurrentUser.CreateSubKey(SetupWizardForm.REG_UNINSTALL);
                if (rkUn != null)
                {
                    rkUn.SetValue("DisplayName", "PrintHub Pro Desktop Software");
                    rkUn.SetValue("DisplayVersion", AGENT_VERSION.TrimStart('v'));
                    rkUn.SetValue("Publisher", "PrintHub Pro");
                    rkUn.SetValue("InstallLocation", installDir);
                    rkUn.SetValue("DisplayIcon", targetExe);
                    rkUn.SetValue("UninstallString", "\"" + uninstExe + "\" --uninstall");
                    rkUn.SetValue("NoModify", 1, RegistryValueKind.DWord);
                    rkUn.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                    rkUn.Close();
                }
            }
            catch { }
        }

        private static void PerformUninstall()
        {
            if (MessageBox.Show("Uninstall PrintHub Pro Desktop Software from this PC?", "Confirm Uninstall", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes)
            {
                return;
            }
            try
            {
                foreach (Process p in Process.GetProcessesByName("PrintHubAgent"))
                {
                    try { p.Kill(); p.WaitForExit(2000); } catch { }
                }
                RegistryKey rkRun = Registry.CurrentUser.OpenSubKey(SetupWizardForm.REG_RUN, true);
                if (rkRun != null) { rkRun.DeleteValue("PrintHubPro", false); rkRun.Close(); }
                Registry.CurrentUser.DeleteSubKeyTree(SetupWizardForm.REG_UNINSTALL, false);

                string desktopLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "PrintHub Pro.lnk");
                if (File.Exists(desktopLnk)) File.Delete(desktopLnk);

                string menuDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "PrintHub Pro");
                if (Directory.Exists(menuDir)) Directory.Delete(menuDir, true);

                string installDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro");
                string bat = Path.Combine(Path.GetTempPath(), "PrintHubPro-uninstall.bat");
                File.WriteAllText(bat, "@echo off\r\ntimeout /t 2 /nobreak >nul\r\nrmdir /s /q \"" + installDir + "\" >nul 2>&1\r\ndel \"%~f0\"", Encoding.ASCII);
                Process.Start(new ProcessStartInfo { FileName = bat, CreateNoWindow = true, UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden });

                MessageBox.Show("PrintHub Pro Desktop Software has been uninstalled.", "Uninstall Complete", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Uninstall error: " + ex.Message);
            }
        }

        private static void CreateShortcut(string lnkPath, string targetExe, string arguments, string workDir, string description)
        {
            try
            {
                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                if (shellType == null) return;
                dynamic shell = Activator.CreateInstance(shellType);
                dynamic shortcut = shell.CreateShortcut(lnkPath);
                shortcut.TargetPath = targetExe;
                shortcut.Arguments = arguments;
                shortcut.WorkingDirectory = workDir;
                shortcut.IconLocation = targetExe + ",0";
                shortcut.Description = description;
                shortcut.Save();
            }
            catch { }
        }

        private static string BuildDiagnosticsJson()
        {
            List<Dictionary<string, object>> pObjs = new List<Dictionary<string, object>>();
            string defPrinter = "";
            try { defPrinter = new PrinterSettings().PrinterName ?? ""; } catch { }
            try
            {
                foreach (string p in PrinterSettings.InstalledPrinters)
                {
                    Dictionary<string, object> it = new Dictionary<string, object>();
                    it["name"] = p;
                    it["isDefault"] = string.Equals(p, defPrinter, StringComparison.OrdinalIgnoreCase);
                    pObjs.Add(it);
                }
            }
            catch { }
            Dictionary<string, object> root = new Dictionary<string, object>();
            root["success"] = true;
            root["app"] = "PrintHub Pro Setup Installer";
            root["version"] = AGENT_VERSION;
            root["channel"] = CHANNEL;
            root["machineName"] = Environment.MachineName;
            root["installDir"] = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro");
            root["printerCount"] = pObjs.Count;
            root["defaultPrinter"] = defPrinter;
            root["printers"] = pObjs;
            return new JavaScriptSerializer().Serialize(root);
        }

        private static string CheckUpdateRawJson()
        {
            try
            {
                string apiUrl = SetupWizardForm.DEFAULT_API_URL;
                string shopCode = "";
                string cfgPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PrintHubPro", "config.json");
                if (File.Exists(cfgPath))
                {
                    try
                    {
                        Dictionary<string, object> existing = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(cfgPath, Encoding.UTF8));
                        if (existing != null)
                        {
                            if (existing.ContainsKey("apiUrl") && existing["apiUrl"] != null && !string.IsNullOrEmpty(existing["apiUrl"].ToString()))
                                apiUrl = existing["apiUrl"].ToString().Trim().TrimEnd('/');
                            if (existing.ContainsKey("shopCode") && existing["shopCode"] != null)
                                shopCode = existing["shopCode"].ToString().Trim().ToUpperInvariant();
                        }
                    }
                    catch { }
                }
                using (WebClient wc = new WebClient())
                {
                    wc.Encoding = Encoding.UTF8;
                    string url = apiUrl + "/api/v1/public/agent/update-check?currentVersion=" + AGENT_VERSION;
                    if (!string.IsNullOrEmpty(shopCode)) url += "&shopCode=" + Uri.EscapeDataString(shopCode);
                    return wc.DownloadString(url);
                }
            }
            catch (Exception ex)
            {
                return "{\"success\":false,\"error\":\"" + ex.Message.Replace("\"", "'") + "\"}";
            }
        }
    }
}
