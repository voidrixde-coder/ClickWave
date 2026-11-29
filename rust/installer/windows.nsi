Unicode True
RequestExecutionLevel user
SetCompressor /SOLID lzma
Name "ClickWave"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\ClickWave Rust"
InstallDirRegKey HKCU "Software\ClickWaveRust" "InstallDir"

!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!define MUI_ICON "${ROOT}\assets\icon.ico"
!define MUI_UNICON "${ROOT}\assets\icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "${ROOT}\build\installerSidebar.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_BITMAP "${ROOT}\build\installerHeader.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT HKCU
!define MUI_LANGDLL_REGISTRY_KEY "Software\ClickWaveRust"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(CwWelcome)"
!define MUI_WELCOMEPAGE_TEXT "$(CwIntro)"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION Launch
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "German"
LangString CwWelcome ${LANG_ENGLISH} "Welcome to ClickWave"
LangString CwWelcome ${LANG_GERMAN} "Willkommen bei ClickWave"
LangString CwIntro ${LANG_ENGLISH} "Give your keyboard, mouse and controller a sound of their own. After installation, open ClickWave to review the terms, choose a theme and test your devices."
LangString CwIntro ${LANG_GERMAN} "Gib Tastatur, Maus und Controller deinen Sound. Nach der Installation kannst du die Nutzungsbedingungen lesen, ein Design wählen und deine Geräte testen."

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1033 "ProductName" "ClickWave"
VIAddVersionKey /LANG=1033 "FileDescription" "ClickWave Windows Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "ClickWave contributors"

Function .onInit
  SetShellVarContext current
  IfSilent skipLanguage
  !insertmacro MUI_LANGDLL_DISPLAY
  skipLanguage:
  ${GetParameters} $2
  ClearErrors
  ${GetOptions} $2 "/WAITPID=" $0
  IfErrors endWait
  System::Call 'kernel32::OpenProcess(i 0x00100000, i 0, i r0) p .r1'
  ${If} $1 != 0
    System::Call 'kernel32::WaitForSingleObject(p r1, i 30000) i .r0'
    System::Call 'kernel32::CloseHandle(p r1)'
    ${If} $0 == 258
      SetErrorLevel 3
      Abort
    ${EndIf}
  ${EndIf}
  endWait:
FunctionEnd

Function Launch
  ${If} $LANGUAGE == 1031
    Exec '"$INSTDIR\ClickWave.exe" --setup-lang=de'
  ${Else}
    Exec '"$INSTDIR\ClickWave.exe" --setup-lang=en'
  ${EndIf}
FunctionEnd

Section "ClickWave"
  SetOutPath "$INSTDIR"
  File "${BIN}\ClickWave.exe"
  File "${BIN}\SDL2.dll"
  File "${BIN}\WebView2Loader.dll"
  File /oname=SDL-LICENSE.txt "${BIN}\SDL-LICENSE.txt"
  File "${ROOT}\LICENSE"
  File "${ROOT}\CREDITS.md"
  File "${ROOT}\SOUNDLISTE.md"
  SetOutPath "$INSTDIR\renderer"
  File /r "${ROOT}\renderer\*.*"
  SetOutPath "$INSTDIR\assets"
  File /r "${ROOT}\assets\*.*"
  SetOutPath "$INSTDIR\packs"
  File /r "${ROOT}\packs\*.*"
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\ClickWaveRust" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ClickWaveRust" "DisplayName" "ClickWave (Rust)"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ClickWaveRust" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ClickWaveRust" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ClickWaveRust" "DisplayIcon" "$INSTDIR\assets\icon.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ClickWaveRust" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  CreateShortcut "$SMPROGRAMS\ClickWave (Rust).lnk" "$INSTDIR\ClickWave.exe" "" "$INSTDIR\assets\icon.ico"
  ${GetParameters} $2
  ClearErrors
  ${GetOptions} $2 "/RESTART" $0
  IfErrors endRestart
  Call Launch
  endRestart:
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\ClickWave (Rust).lnk"
  Delete "$INSTDIR\ClickWave.exe"
  Delete "$INSTDIR\SDL2.dll"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\SDL-LICENSE.txt"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\CREDITS.md"
  Delete "$INSTDIR\SOUNDLISTE.md"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir /r "$INSTDIR\renderer"
  RMDir /r "$INSTDIR\assets"
  RMDir /r "$INSTDIR\packs"
  DeleteRegKey HKCU "Software\ClickWaveRust"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ClickWaveRust"
  RMDir "$INSTDIR"
SectionEnd
