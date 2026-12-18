# DAWning en un Stream Deck con Linux

El programa de Elgato no existe para Linux. Estas son las mismas teclas de
DAWning que el perfil del Mac (con los atajos de un PC: Ctrl, Alt, Mayús),
para **StreamController**, que es libre y maneja los mismos aparatos.

1. Instala StreamController desde Flathub (`flatpak install flathub
   com.core447.StreamController`) y ábrelo una vez con el Stream Deck enchufado.
2. En su tienda (Store ▸ Plugins), instala los plugins **OS** y **Deck**.
3. Cierra StreamController y pasa `bash instalar.sh` desde esta carpeta.
4. Ábrelo y elige la página **DAWning** para tu Stream Deck.

Son dos páginas de 15 teclas: la tecla MÁS (abajo a la derecha) lleva a la de
pistas y herramientas, y VOLVER trae de vuelta. Las teclas mandan el atajo a
la ventana que tenga delante, así que DAWning tiene que estar delante. En
Wayland, StreamController pide permiso para escribir teclas la primera vez.

Para quitarlas: `bash instalar.sh --quitar`.
