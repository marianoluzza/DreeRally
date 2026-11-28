; DreeRally installer (Inno Setup 6.5 or later). Build it with scripts\Build-Installer.ps1.
;
; DreeRally does not include any Death Rally data. The installer copies it from a Death Rally for
; Windows installation folder or extracts it from its installer, DeathRallyWin_10.exe, with 7-Zip.
; Unattended: setup.exe /VERYSILENT /ASSETS="<folder or DeathRallyWin_10.exe>"

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
#ifndef SevenZipDir
  #define SevenZipDir "C:\Program Files\7-Zip"
#endif
#ifndef VcRuntimeDir
  #error Define VcRuntimeDir, the folder with the x86 vcruntime140.dll
#endif
#define Root ".."

[Setup]
AppId={{5B8D3C0E-7E61-4C2B-9C1A-2F4D6B1E9A70}
AppName=DreeRally
AppVersion={#AppVersion}
AppVerName=DreeRally {#AppVersion}
AppPublisher=DreeRally
AppPublisherURL=https://github.com/marianoluzza/DreeRally
AppSupportURL=https://github.com/marianoluzza/DreeRally/issues
; The game writes its configuration, saves and screenshots next to the executable, so it is
; installed per user, where that folder is writable.
PrivilegesRequired=lowest
DefaultDirName={autopf}\DreeRally
DisableProgramGroupPage=yes
SetupIconFile=DreeRally.ico
UninstallDisplayIcon={code:GameIcon}
OutputDir={#Root}\.local\dist
OutputBaseFilename=DreeRally-{#AppVersion}-setup
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "italian"; MessagesFile: "compiler:Languages\Italian.isl"
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[CustomMessages]
AssetsCaption=Death Rally files
AssetsDescription=DreeRally plays with the data of the original Death Rally for Windows.
AssetsIntro=DreeRally does not include the game data. Death Rally for Windows is free: if you do not have it, download its installer, DeathRallyWin_10.exe.
AssetsKeep=Keep the Death Rally files already in the installation folder
AssetsFolder=Copy them from a Death Rally installation folder:
AssetsInstaller=Extract them from the Death Rally installer (DeathRallyWin_10.exe):
AssetsBrowse=Browse...
AssetsDownload=Download Death Rally for Windows
AssetsChooseFolder=Choose the folder where Death Rally for Windows is installed.
AssetsChooseInstaller=Choose the Death Rally installer, DeathRallyWin_10.exe.
AssetsInstallerFilter=Death Rally installer (*.exe)|*.exe
AssetsMissing=These Death Rally files are missing from %1:%n%n%2
AssetsExtracting=Extracting the Death Rally files...
AssetsExtractFailed=The Death Rally files could not be extracted from %1 (7-Zip exit code %2).
AssetsNeed64=Extracting the installer needs 64-bit Windows. Install Death Rally and choose its folder instead.
AssetsNotFound=No Death Rally files were found. Run the setup with /ASSETS="<folder or DeathRallyWin_10.exe>".
FullScreen=DreeRally (full screen)
spanish.AssetsCaption=Archivos de Death Rally
spanish.AssetsDescription=DreeRally se juega con los datos del Death Rally original para Windows.
spanish.AssetsIntro=DreeRally no incluye los datos del juego. Death Rally para Windows es gratis: si no lo tiene, descargue su instalador, DeathRallyWin_10.exe.
spanish.AssetsKeep=Conservar los archivos de Death Rally que ya están en la carpeta de instalación
spanish.AssetsFolder=Copiarlos de una carpeta donde está instalado Death Rally:
spanish.AssetsInstaller=Extraerlos del instalador de Death Rally (DeathRallyWin_10.exe):
spanish.AssetsBrowse=Examinar...
spanish.AssetsDownload=Descargar Death Rally para Windows
spanish.AssetsChooseFolder=Elija la carpeta donde está instalado Death Rally para Windows.
spanish.AssetsChooseInstaller=Elija el instalador de Death Rally, DeathRallyWin_10.exe.
spanish.AssetsInstallerFilter=Instalador de Death Rally (*.exe)|*.exe
spanish.AssetsMissing=Faltan estos archivos de Death Rally en %1:%n%n%2
spanish.AssetsExtracting=Extrayendo los archivos de Death Rally...
spanish.AssetsExtractFailed=No se pudieron extraer los archivos de Death Rally de %1 (7-Zip terminó con el código %2).
spanish.AssetsNeed64=Para extraer el instalador hace falta Windows de 64 bits. Instale Death Rally y elija su carpeta.
spanish.AssetsNotFound=No se encontraron los archivos de Death Rally. Ejecute la instalación con /ASSETS="<carpeta o DeathRallyWin_10.exe>".
spanish.FullScreen=DreeRally (pantalla completa)

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "{#Root}\Release\DreeRally.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#VcRuntimeDir}\vcruntime140.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Root}\lang\*"; DestDir: "{app}\lang"; Flags: ignoreversion
Source: "{#Root}\mods\*"; DestDir: "{app}\mods"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#Root}\README.md"; DestDir: "{app}"; DestName: "README.txt"; Flags: ignoreversion
Source: "{#Root}\doc\CHANGELOG.md"; DestDir: "{app}"; DestName: "CHANGELOG.txt"; Flags: ignoreversion
Source: "{#SevenZipDir}\License.txt"; DestDir: "{app}\licenses"; DestName: "7-Zip.txt"; Flags: ignoreversion
; Only used during setup, to extract DeathRallyWin_10.exe.
Source: "{#SevenZipDir}\7z.exe"; Flags: dontcopy
Source: "{#SevenZipDir}\7z.dll"; Flags: dontcopy
; The original data, from the folder chosen or extracted on the Death Rally files page.
Source: "{code:AssetDir}\ENGINE.BPA"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\IBFILES.BPA"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\MENU.BPA"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\MUSICS.BPA"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\TR?.BPA"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\ENDANI.haf"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\SANIM.haf"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\SDL.dll"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\fmod.dll"; DestDir: "{app}"; Flags: external ignoreversion; Check: CopyAssets
Source: "{code:AssetDir}\ENDANI0.HAF"; DestDir: "{app}"; Flags: external ignoreversion skipifsourcedoesntexist; Check: CopyAssets
Source: "{code:AssetDir}\msvcr71.dll"; DestDir: "{app}"; Flags: external ignoreversion skipifsourcedoesntexist; Check: CopyAssets
Source: "{code:AssetDir}\end.bmp"; DestDir: "{app}"; Flags: external ignoreversion skipifsourcedoesntexist; Check: CopyAssets
Source: "{code:AssetDir}\rmd.bmp"; DestDir: "{app}"; Flags: external ignoreversion skipifsourcedoesntexist; Check: CopyAssets
Source: "{code:AssetDir}\DR.ICO"; DestDir: "{app}"; Flags: external ignoreversion skipifsourcedoesntexist; Check: CopyAssets
Source: "{code:AssetDir}\license.txt"; DestDir: "{app}\licenses"; DestName: "Death Rally.txt"; Flags: external ignoreversion skipifsourcedoesntexist; Check: CopyAssets

[Icons]
Name: "{autoprograms}\DreeRally"; Filename: "{app}\DreeRally.exe"; Parameters: "-window"; WorkingDir: "{app}"; IconFilename: "{code:GameIcon}"
Name: "{autoprograms}\{cm:FullScreen}"; Filename: "{app}\DreeRally.exe"; WorkingDir: "{app}"; IconFilename: "{code:GameIcon}"
Name: "{autodesktop}\DreeRally"; Filename: "{app}\DreeRally.exe"; Parameters: "-window"; WorkingDir: "{app}"; IconFilename: "{code:GameIcon}"; Tasks: desktopicon

[Run]
Filename: "{app}\DreeRally.exe"; Parameters: "-window"; WorkingDir: "{app}"; Description: "{cm:LaunchProgram,DreeRally}"; Flags: postinstall nowait skipifsilent

[UninstallDelete]
; Saves, dr.cfg and screenshots stay; the session logs go.
Type: filesandordirs; Name: "{app}\logs"

[Code]
const
  DownloadUrl = 'https://www.moddb.com/groups/free-software-initiative/downloads/death-rally-windows-full-version';
  InstallerName = 'DeathRallyWin_10.exe';

var
  RequiredFiles, OptionalFiles: TArrayOfString;
  AssetsPage: TWizardPage;
  KeepRadio, FolderRadio, InstallerRadio: TNewRadioButton;
  FolderEdit, InstallerEdit: TNewEdit;
  FolderButton, InstallerButton: TNewButton;
  // 'keep', 'folder' or 'installer'
  AssetMode, AssetSource, AssetFolder: String;

procedure AddFile(var Files: TArrayOfString; const Name: String);
begin
  SetArrayLength(Files, GetArrayLength(Files) + 1);
  Files[GetArrayLength(Files) - 1] := Name;
end;

function MissingFiles(const Dir: String): String;
var
  I: Integer;
begin
  Result := '';
  for I := 0 to GetArrayLength(RequiredFiles) - 1 do
    if not FileExists(AddBackslash(Dir) + RequiredFiles[I]) then
      Result := Result + RequiredFiles[I] + #13#10;
end;

function HasAssets(const Dir: String): Boolean;
begin
  Result := (Dir <> '') and (MissingFiles(Dir) = '');
end;

function AssetDir(Param: String): String;
begin
  Result := AssetFolder;
end;

function CopyAssets: Boolean;
begin
  Result := AssetMode <> 'keep';
end;

// The original installer registers an uninstall entry; otherwise try its usual folder.
function FindInRoot(const Root: Integer): String;
var
  Names: TArrayOfString;
  I: Integer;
  Key, Name, Dir: String;
begin
  Result := '';
  if not RegGetSubkeyNames(Root, 'Software\Microsoft\Windows\CurrentVersion\Uninstall', Names) then
    Exit;
  for I := 0 to GetArrayLength(Names) - 1 do
  begin
    Key := 'Software\Microsoft\Windows\CurrentVersion\Uninstall\' + Names[I];
    if RegQueryStringValue(Root, Key, 'DisplayName', Name) and (Pos('death rally', Lowercase(Name)) > 0) then
    begin
      Dir := '';
      if not RegQueryStringValue(Root, Key, 'InstallLocation', Dir) or (Dir = '') then
        if RegQueryStringValue(Root, Key, 'UninstallString', Dir) then
          Dir := ExtractFileDir(RemoveQuotes(Dir));
      if HasAssets(Dir) then
      begin
        Result := Dir;
        Exit;
      end;
    end;
  end;
end;

function FindInstalledFolder: String;
begin
  Result := FindInRoot(HKLM32);
  if (Result = '') and IsWin64 then
    Result := FindInRoot(HKLM64);
  if Result = '' then
    Result := FindInRoot(HKCU);
  if (Result = '') and HasAssets(ExpandConstant('{commonpf32}\Death Rally')) then
    Result := ExpandConstant('{commonpf32}\Death Rally');
end;

function FindInstallerFile: String;
begin
  Result := ExpandConstant('{src}\') + InstallerName;
  if not FileExists(Result) then
    Result := AddBackslash(GetEnv('USERPROFILE')) + 'Downloads\' + InstallerName;
  if not FileExists(Result) then
    Result := '';
end;

procedure UpdateControls;
begin
  FolderEdit.Enabled := FolderRadio.Checked;
  FolderButton.Enabled := FolderRadio.Checked;
  InstallerEdit.Enabled := InstallerRadio.Checked;
  InstallerButton.Enabled := InstallerRadio.Checked;
end;

procedure RadioClick(Sender: TObject);
begin
  UpdateControls;
end;

procedure FolderButtonClick(Sender: TObject);
var
  Dir: String;
begin
  Dir := FolderEdit.Text;
  if BrowseForFolder(CustomMessage('AssetsChooseFolder'), Dir, False) then
    FolderEdit.Text := Dir;
end;

procedure InstallerButtonClick(Sender: TObject);
var
  FileName: String;
begin
  FileName := InstallerEdit.Text;
  if GetOpenFileName(CustomMessage('AssetsChooseInstaller'), FileName, ExtractFileDir(FileName),
    CustomMessage('AssetsInstallerFilter'), 'exe') then
    InstallerEdit.Text := FileName;
end;

procedure DownloadClick(Sender: TObject);
var
  ErrorCode: Integer;
begin
  ShellExecAsOriginalUser('open', DownloadUrl, '', '', SW_SHOWNORMAL, ewNoWait, ErrorCode);
end;

function AddRadio(const Caption: String; const Top: Integer): TNewRadioButton;
begin
  Result := TNewRadioButton.Create(AssetsPage);
  Result.Parent := AssetsPage.Surface;
  Result.Caption := Caption;
  Result.Top := Top;
  Result.Width := AssetsPage.SurfaceWidth;
  Result.OnClick := @RadioClick;
end;

procedure AddPathRow(const Top: Integer; var Edit: TNewEdit; var Button: TNewButton; const OnClick: TNotifyEvent);
begin
  Button := TNewButton.Create(AssetsPage);
  Button.Parent := AssetsPage.Surface;
  Button.Caption := CustomMessage('AssetsBrowse');
  Button.Width := ScaleX(80);
  Button.Height := ScaleY(23);
  Button.Left := AssetsPage.SurfaceWidth - Button.Width;
  Button.Top := Top;
  Button.OnClick := OnClick;
  Edit := TNewEdit.Create(AssetsPage);
  Edit.Parent := AssetsPage.Surface;
  Edit.Left := ScaleX(16);
  Edit.Top := Top + ScaleY(1);
  Edit.Width := Button.Left - Edit.Left - ScaleX(8);
end;

procedure InitializeWizard;
var
  Intro, Link: TNewStaticText;
  Top: Integer;
begin
  AssetsPage := CreateCustomPage(wpSelectDir, CustomMessage('AssetsCaption'), CustomMessage('AssetsDescription'));

  Intro := TNewStaticText.Create(AssetsPage);
  Intro.Parent := AssetsPage.Surface;
  Intro.Width := AssetsPage.SurfaceWidth;
  Intro.WordWrap := True;
  Intro.Caption := CustomMessage('AssetsIntro');

  Link := TNewStaticText.Create(AssetsPage);
  Link.Parent := AssetsPage.Surface;
  Link.Top := Intro.Top + Intro.Height + ScaleY(4);
  Link.Caption := CustomMessage('AssetsDownload');
  Link.Font.Style := [fsUnderline];
  Link.Font.Color := clHotLight;
  Link.Cursor := crHand;
  Link.OnClick := @DownloadClick;

  Top := Link.Top + Link.Height + ScaleY(14);
  KeepRadio := AddRadio(CustomMessage('AssetsKeep'), Top);
  FolderRadio := AddRadio(CustomMessage('AssetsFolder'), Top + ScaleY(26));
  AddPathRow(Top + ScaleY(48), FolderEdit, FolderButton, @FolderButtonClick);
  InstallerRadio := AddRadio(CustomMessage('AssetsInstaller'), Top + ScaleY(84));
  AddPathRow(Top + ScaleY(106), InstallerEdit, InstallerButton, @InstallerButtonClick);

  FolderEdit.Text := FindInstalledFolder;
  InstallerEdit.Text := FindInstallerFile;
  if FolderEdit.Text <> '' then
    FolderRadio.Checked := True
  else
    InstallerRadio.Checked := True;
  UpdateControls;
end;

procedure CurPageChanged(CurPageID: Integer);
begin
  if CurPageID = AssetsPage.ID then
  begin
    KeepRadio.Enabled := HasAssets(WizardDirValue);
    if KeepRadio.Enabled then
      KeepRadio.Checked := True
    else if KeepRadio.Checked then
      FolderRadio.Checked := True;
    UpdateControls;
  end;
end;

// The original icon comes with the original data; without it, the one of the executable.
function GameIcon(Param: String): String;
begin
  Result := ExpandConstant('{app}\DR.ICO');
  if not FileExists(Result) then
    Result := ExpandConstant('{app}\DreeRally.exe');
end;

function InitializeSetup: Boolean;
begin
  AddFile(RequiredFiles, 'ENGINE.BPA');
  AddFile(RequiredFiles, 'IBFILES.BPA');
  AddFile(RequiredFiles, 'MENU.BPA');
  AddFile(RequiredFiles, 'MUSICS.BPA');
  AddFile(RequiredFiles, 'TR0.BPA');
  AddFile(RequiredFiles, 'TR1.BPA');
  AddFile(RequiredFiles, 'TR2.BPA');
  AddFile(RequiredFiles, 'TR3.BPA');
  AddFile(RequiredFiles, 'TR4.BPA');
  AddFile(RequiredFiles, 'TR5.BPA');
  AddFile(RequiredFiles, 'TR6.BPA');
  AddFile(RequiredFiles, 'TR7.BPA');
  AddFile(RequiredFiles, 'TR8.BPA');
  AddFile(RequiredFiles, 'TR9.BPA');
  AddFile(RequiredFiles, 'ENDANI.haf');
  AddFile(RequiredFiles, 'SANIM.haf');
  AddFile(RequiredFiles, 'SDL.dll');
  AddFile(RequiredFiles, 'fmod.dll');
  AddFile(OptionalFiles, 'ENDANI0.HAF');
  AddFile(OptionalFiles, 'msvcr71.dll');
  AddFile(OptionalFiles, 'end.bmp');
  AddFile(OptionalFiles, 'rmd.bmp');
  AddFile(OptionalFiles, 'DR.ICO');
  AddFile(OptionalFiles, 'license.txt');
  Result := True;
end;

// Silent installs skip the wizard pages: /ASSETS= or what can be found decides.
procedure ChooseAssetsSilently;
var
  Source: String;
begin
  Source := ExpandConstant('{param:ASSETS|}');
  if (Source = '') and HasAssets(WizardDirValue) then
  begin
    AssetMode := 'keep';
    Exit;
  end;
  if Source = '' then
    Source := FindInstalledFolder;
  if Source = '' then
    Source := FindInstallerFile;
  AssetSource := Source;
  if DirExists(Source) then
    AssetMode := 'folder'
  else if FileExists(Source) then
    AssetMode := 'installer';
end;

function ExtractInstaller(const FileName: String): String;
var
  Dest, Names: String;
  I, Code: Integer;
  Progress: TOutputProgressWizardPage;
begin
  Result := '';
  Dest := ExpandConstant('{tmp}\original');
  ExtractTemporaryFile('7z.exe');
  ExtractTemporaryFile('7z.dll');
  Names := '';
  for I := 0 to GetArrayLength(RequiredFiles) - 1 do
    Names := Names + ' "' + RequiredFiles[I] + '"';
  for I := 0 to GetArrayLength(OptionalFiles) - 1 do
    Names := Names + ' "' + OptionalFiles[I] + '"';
  Progress := nil;
  if not WizardSilent then
  begin
    Progress := CreateOutputProgressPage(CustomMessage('AssetsCaption'), CustomMessage('AssetsExtracting'));
    Progress.ProgressBar.Style := npbstMarquee;
    Progress.Show;
  end;
  try
    // Exit code 1 is a warning: an optional file is not in this installer.
    if not Exec(ExpandConstant('{tmp}\7z.exe'), 'e -y -o"' + Dest + '" "' + FileName + '"' + Names,
      '', SW_HIDE, ewWaitUntilTerminated, Code) or (Code > 1) then
      Result := FmtMessage(CustomMessage('AssetsExtractFailed'), [FileName, IntToStr(Code)]);
  finally
    if Progress <> nil then
      Progress.Hide;
  end;
  AssetFolder := Dest;
end;

// Extracts the installer if that was the choice and checks the files. Returns an error, or ''.
function PrepareAssets: String;
var
  Missing: String;
begin
  Result := '';
  if AssetMode = 'keep' then
    Exit;
  if AssetMode = '' then
  begin
    Result := CustomMessage('AssetsNotFound');
    Exit;
  end;
  if AssetMode = 'installer' then
  begin
    Result := ExtractInstaller(AssetSource);
    if Result <> '' then
      Exit;
  end
  else
    AssetFolder := AssetSource;
  Missing := MissingFiles(AssetFolder);
  if Missing <> '' then
    Result := FmtMessage(CustomMessage('AssetsMissing'), [AssetSource, Missing]);
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  Error: String;
begin
  Result := True;
  // Silent installs also go through here; PrepareToInstall handles them.
  if WizardSilent then
    Exit;
  if CurPageID = wpReady then
  begin
    Error := PrepareAssets;
    if Error <> '' then
    begin
      MsgBox(Error, mbError, MB_OK);
      Result := False;
    end;
    Exit;
  end;
  if CurPageID <> AssetsPage.ID then
    Exit;
  if KeepRadio.Checked then
    AssetMode := 'keep'
  else if FolderRadio.Checked then
  begin
    Error := MissingFiles(FolderEdit.Text);
    if FolderEdit.Text = '' then
      Error := CustomMessage('AssetsChooseFolder')
    else if Error <> '' then
      Error := FmtMessage(CustomMessage('AssetsMissing'), [FolderEdit.Text, Error]);
    AssetMode := 'folder';
    AssetSource := FolderEdit.Text;
  end
  else
  begin
    Error := '';
    if not FileExists(InstallerEdit.Text) then
      Error := CustomMessage('AssetsChooseInstaller')
    else if not IsWin64 then
      Error := CustomMessage('AssetsNeed64');
    AssetMode := 'installer';
    AssetSource := InstallerEdit.Text;
  end;
  if Error <> '' then
  begin
    MsgBox(Error, mbError, MB_OK);
    Result := False;
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if WizardSilent then
  begin
    ChooseAssetsSilently;
    Result := PrepareAssets;
  end;
end;
