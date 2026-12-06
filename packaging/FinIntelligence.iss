#ifndef AppVersion
  #define AppVersion "0.1.2"
#endif

[Setup]
AppId={{4B2D3C19-984B-4F03-84A3-F6A80289C4C1}
AppName=FinIntelligence
AppVersion={#AppVersion}
AppPublisher=FinIntelligence
DefaultDirName={localappdata}\Programs\FinIntelligence
DefaultGroupName=FinIntelligence
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\dist
OutputBaseFilename=FinIntelligence-Setup-{#AppVersion}
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\FinIntelligence.exe
CloseApplications=yes
CloseApplicationsFilter=FinIntelligence.exe

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Shortcuts:"; Flags: unchecked

[Files]
Source: ".work\image\FinIntelligence\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\FinIntelligence"; Filename: "{app}\FinIntelligence.exe"; WorkingDir: "{app}"
Name: "{autodesktop}\FinIntelligence"; Filename: "{app}\FinIntelligence.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\FinIntelligence.exe"; Description: "Launch FinIntelligence"; Flags: postinstall nowait skipifsilent
