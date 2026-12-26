; ============================================================================
; DAWning para Windows · el instalador (NSIS 3, port a Windows, fase 5,
; 18-dic-2026). Lo llama _windows/hacer.sh con INSTALADOR=1:
;   makensis -DVERSION=0.9.2 -DORIGEN=<carpeta de la app> -DSALIDA=<setup.exe> dawning.nsi
;
; Para el usuario, sin pedir permisos de administrador: la app va a
; %LOCALAPPDATA%\Programs\DAWning, con su acceso en el menú Inicio (y en el
; escritorio si se quiere), los .dawning, .dawnpack y .dusking se abren con DAWning (con
; sus iconos) y se desinstala desde Configuración ▸ Aplicaciones.
; En castellano, inglés o catalán, según Windows.
; ============================================================================
Unicode true
!include "MUI2.nsh"

!ifndef VERSION
  !define VERSION "0.0.0"
!endif
Name "DAWning"
OutFile "${SALIDA}"
InstallDir "$LOCALAPPDATA\Programs\DAWning"
InstallDirRegKey HKCU "Software\DAWning" "Carpeta"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "DAWning ${VERSION}"
; VIProductVersion pide cuatro números: a una versión de tres (0.9.3) se le
; añade «.0»; una de cuatro (0.9.3.1, 19-dic-2026) va tal cual. Lo decide
; _windows/hacer.sh y lo pasa en VIVERSION.
!ifdef VIVERSION
  VIProductVersion "${VIVERSION}"
!else
  VIProductVersion "${VERSION}.0"
!endif
VIAddVersionKey /LANG=0 "ProductName" "DAWning"
VIAddVersionKey /LANG=0 "FileDescription" "DAWning"
VIAddVersionKey /LANG=0 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=0 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=0 "CompanyName" "Labsubs"
VIAddVersionKey /LANG=0 "LegalCopyright" "GPL-3.0"

!define MUI_ICON "${ORIGEN}\DAWning.ico"
!define MUI_UNICON "${ORIGEN}\DAWning.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\DAWning.exe"

!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Catalan"

LangString SecApp ${LANG_SPANISH} "DAWning"
LangString SecApp ${LANG_ENGLISH} "DAWning"
LangString SecApp ${LANG_CATALAN} "DAWning"
LangString SecEscritorio ${LANG_SPANISH} "Acceso en el escritorio"
LangString SecEscritorio ${LANG_ENGLISH} "Desktop shortcut"
LangString SecEscritorio ${LANG_CATALAN} "Accés a l'escriptori"
LangString TipoProyecto ${LANG_SPANISH} "Proyecto de DAWning"
LangString TipoProyecto ${LANG_ENGLISH} "DAWning project"
LangString TipoProyecto ${LANG_CATALAN} "Projecte de DAWning"
LangString TipoPaquete ${LANG_SPANISH} "Paquete de DAWning"
LangString TipoPaquete ${LANG_ENGLISH} "DAWning package"
LangString TipoPaquete ${LANG_CATALAN} "Paquet de DAWning"
LangString TipoDisco ${LANG_SPANISH} "Disco de DUSKing"
LangString TipoDisco ${LANG_ENGLISH} "DUSKing album"
LangString TipoDisco ${LANG_CATALAN} "Disc de DUSKing"
LangString Abierta ${LANG_SPANISH} "DAWning está abierta. Ciérrala y vuelve a intentarlo."
LangString Abierta ${LANG_ENGLISH} "DAWning is running. Close it and try again."
LangString Abierta ${LANG_CATALAN} "DAWning és oberta. Tanca-la i torna-ho a provar."

!define DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\DAWning"

; Un tipo de archivo: su clase, su icono y cómo se abre
!macro Tipo EXT CLASE DESC ICONO
  WriteRegStr HKCU "Software\Classes\${EXT}" "" "${CLASE}"
  WriteRegStr HKCU "Software\Classes\${CLASE}" "" "${DESC}"
  WriteRegStr HKCU "Software\Classes\${CLASE}\DefaultIcon" "" "$INSTDIR\${ICONO},0"
  WriteRegStr HKCU "Software\Classes\${CLASE}\shell\open\command" "" '"$INSTDIR\DAWning.exe" "%1"'
!macroend

Section "!$(SecApp)" SecPrincipal
  SectionIn RO
  ; no se puede sobrescribir DAWning.exe mientras corre
  SetOutPath "$INSTDIR"
  reintentar:
  ClearErrors
  Delete "$INSTDIR\DAWning.exe"
  IfErrors 0 seguir
    MessageBox MB_ICONEXCLAMATION|MB_RETRYCANCEL "$(Abierta)" /SD IDCANCEL IDRETRY reintentar
    Abort
  seguir:
  RMDir /r "$INSTDIR\resources"
  File /r "${ORIGEN}\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar DAWning.exe"
  WriteRegStr HKCU "Software\DAWning" "Carpeta" "$INSTDIR"

  CreateShortCut "$SMPROGRAMS\DAWning.lnk" "$INSTDIR\DAWning.exe" "" "$INSTDIR\DAWning.ico"

  !insertmacro Tipo ".dawning" "DAWning.Proyecto" "$(TipoProyecto)" "Proyecto.ico"
  !insertmacro Tipo ".dawnpack" "DAWning.Paquete" "$(TipoPaquete)" "Paquete.ico"
  !insertmacro Tipo ".dusking" "DUSKing.Disco" "$(TipoDisco)" "Disco.ico"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'

  WriteRegStr HKCU "${DESINST}" "DisplayName" "DAWning"
  WriteRegStr HKCU "${DESINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${DESINST}" "Publisher" "Labsubs"
  WriteRegStr HKCU "${DESINST}" "DisplayIcon" "$INSTDIR\DAWning.ico"
  WriteRegStr HKCU "${DESINST}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${DESINST}" "UninstallString" '"$INSTDIR\Desinstalar DAWning.exe"'
  WriteRegStr HKCU "${DESINST}" "QuietUninstallString" '"$INSTDIR\Desinstalar DAWning.exe" /S'
  WriteRegDWORD HKCU "${DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${DESINST}" "NoRepair" 1
SectionEnd

Section "$(SecEscritorio)" SecEscritorio
  CreateShortCut "$DESKTOP\DAWning.lnk" "$INSTDIR\DAWning.exe" "" "$INSTDIR\DAWning.ico"
SectionEnd

Section "Uninstall"
  Delete "$SMPROGRAMS\DAWning.lnk"
  Delete "$DESKTOP\DAWning.lnk"
  ; los tipos, sólo si siguen siendo nuestros
  ReadRegStr $0 HKCU "Software\Classes\.dawning" ""
  StrCmp $0 "DAWning.Proyecto" 0 +2
    DeleteRegKey HKCU "Software\Classes\.dawning"
  ReadRegStr $0 HKCU "Software\Classes\.dawnpack" ""
  StrCmp $0 "DAWning.Paquete" 0 +2
    DeleteRegKey HKCU "Software\Classes\.dawnpack"
  ReadRegStr $0 HKCU "Software\Classes\.dusking" ""
  StrCmp $0 "DUSKing.Disco" 0 +2
    DeleteRegKey HKCU "Software\Classes\.dusking"
  DeleteRegKey HKCU "Software\Classes\DAWning.Proyecto"
  DeleteRegKey HKCU "Software\Classes\DAWning.Paquete"
  DeleteRegKey HKCU "Software\Classes\DUSKing.Disco"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  DeleteRegKey HKCU "${DESINST}"
  DeleteRegKey HKCU "Software\DAWning"
  ; la app, fuera; los proyectos y ajustes del usuario (Música, %APPDATA%) se quedan
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
SectionEnd
