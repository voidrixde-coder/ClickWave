!macro customHeader
  LangString CwWelcome 1031 "Willkommen bei ClickWave"
  LangString CwWelcome 1033 "Welcome to ClickWave"
  LangString CwIntro 1031 "ClickWave gibt Tastatur, Maus und Controller deinen Sound. Nach der Installation kannst du die Nutzungsbedingungen und den Datenschutzhinweis lesen, das Design wählen und deine Geräte testen."
  LangString CwIntro 1033 "ClickWave gives your keyboard, mouse and controller a sound of their own. After installation, you can read the terms and privacy notice, choose a design, and test your devices."
  LangString CwFinished 1031 "ClickWave wurde installiert. Öffne die App, um die Einrichtung zu starten."
  LangString CwFinished 1033 "ClickWave is installed. Open the app to start setup."
  LangString CwLaunch 1031 "ClickWave öffnen"
  LangString CwLaunch 1033 "Open ClickWave"
!macroend

!macro customWelcomePage
  !insertmacro skipPageIfUpdated
  !define MUI_WELCOMEPAGE_TITLE "$(CwWelcome)"
  !define MUI_WELCOMEPAGE_TEXT "$(CwIntro)"
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customFinishPage
  Function StartClickWave
    StrCpy $1 "--setup-lang=en"
    ${If} $LANGUAGE == 1031
      StrCpy $1 "--setup-lang=de"
    ${EndIf}
    ${If} ${isUpdated}
      StrCpy $1 "$1 --updated"
    ${EndIf}
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
  FunctionEnd
  !define MUI_FINISHPAGE_TEXT "$(CwFinished)"
  !define MUI_FINISHPAGE_RUN
  !define MUI_FINISHPAGE_RUN_TEXT "$(CwLaunch)"
  !define MUI_FINISHPAGE_RUN_FUNCTION "StartClickWave"
  !insertmacro MUI_PAGE_FINISH
!macroend
