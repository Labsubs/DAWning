/* Guide in English · DUSKing */
Object.assign(GUIA_EN, {
  'sec:dusking': { t: 'DUSKing' },
  'dusking': { t: 'What DUSKing is', busca: 'dusking mastering master album disc record ep songs order window program suite publish',
    h: `<p><b>DUSKing</b> is the mastering suite that sits next to DAWning. DAWning makes songs; DUSKing puts them together as an <b>album</b>: it sets their order, how much silence there is between one and the next, where they overlap, where they are trimmed and at what level each one goes. It has a window of its own, and both can be open at once, each with its own audio engine.</p>
   <p>It opens from <b>Window ▸ DUSKing</b>, and from DUSKing you go back with <b>Window ▸ DAWning</b>. The <b>●</b> dot tells you which one you are in. If the other program is already open, its window comes to the front; in Chrome, where a tab cannot bring another one forward by itself, a notice says so. Playing in one stops the other, so the two never sound on top of each other.</p>
   <h3>The window</h3>
   <ul>
     <li><b>The browser</b>, on the left: your DAWning projects, the audio files already in the album, the audio folder you have opened and the effects. <b>▶</b> previews the audio. <kbd>F3</kbd> folds it away.</li>
     <li><b>The list</b>, in the centre: the album's title and artist and, below, the songs in their order, each with its gap, its length, where it starts, its level, its loudness and whether it is up to date with its project.</li>
     <li><b>The effects</b>, to the right of the list: those of the selected song, those of the whole album and those of your speakers. The <b>Song</b> tab in that column is the <b>panel</b>: everything about the selected song, in figures. With none selected, what applies to the whole album.</li>
     <li><b>The meters</b>, on the far right: spectrum, stereo, level and loudness.</li>
     <li><b>The timeline</b>, at the bottom: the whole album drawn out, with its gaps, its crossfades and its automation curves. It shares its place with the <b>Devices</b>, the controls of the effects. Drag its top edge to give it more or less room.</li>
     <li><b>The top bar</b>: stop, play, record automation, repeat the song, go to the previous or the next one, undo and redo; the <b>In the song</b> and <b>In the album</b> counters; how many songs there are and how long it all lasts; the format of the files; the four <b>Monitor</b> buttons, the load meter, <b>Open in DAWning</b> and <b>Publish…</b>.</li>
   </ul>
   <h3>An album in seven steps</h3>
   <ol>
     <li>Add the songs with <b>Add…</b>, above the list, or by dragging them onto it: DAWning projects or audio files.</li>
     <li>Put them in order by dragging them.</li>
     <li>Set the gaps and the crossfades in the list or on the timeline.</li>
     <li>Press <b>Hear the joins</b> (<kbd>U</kbd>) and listen to how each song goes into the next.</li>
     <li>Add the effects it needs, to each song or to the whole album, and check on the meters what loudness it ends up at.</li>
     <li><b>File ▸ Save…</b> (<kbd>⌘S</kbd>), and the album stays in its folder.</li>
     <li><b>Publish…</b> (<kbd>⇧⌘E</kbd>), and out come the songs and the album, ready to send.</li>
   </ol>
   <div class="gnota">Appearance, language and audio settings are the same as in DAWning. Sound goes through untouched: a song with no trims, no fades, no effects and its level at 0 dB leaves the master identical to what is in its file.</div>` },
  'dusking-temas': { t: 'The songs on the album', busca: 'dusking songs tracks list playlist add order reorder move rename level volume gain panel replace swap mix split divide remove delete colour missing audio wav aiff flac mp3',
    h: `<h3>Adding</h3>
   <p>A song is an audio file or a DAWning project; <b>Songs that are DAWning projects</b> covers the projects. Files are added in four ways, and all of them take several at once:</p>
   <ul>
     <li><b>File ▸ Add audio files…</b> (<kbd>⌘I</kbd>), or the <b>Add…</b> button on the list: they go at the end.</li>
     <li>Dragging files or folders from the computer onto the <b>list</b> or the <b>timeline</b>: they go where you drop them, and a line shows where.</li>
     <li>Dragging an audio file from the <b>browser</b>, or double-clicking it: it goes after the selected song.</li>
     <li>Dropping a <code>.dusking</code> album: it opens.</li>
   </ul>
   <p><b>WAV</b>, <b>AIFF</b>, <b>FLAC</b>, <b>MP3</b>, <b>M4A</b>, <b>OGG</b> and <b>OPUS</b> are read. The files in a folder come in by name, and 10 goes after 9. If every name starts with its position —«01 - Dawn», «02 - Tide»—, the number is dropped, since the list already gives it.</p>
   <h3>Ordering and naming</h3>
   <ul>
     <li>Drag a row to its place, or move the selected one with <kbd>⌥↑</kbd> and <kbd>⌥↓</kbd>. Each song takes its gap along.</li>
     <li>Double-click the name, or press <kbd>F2</kbd>, to change it. The file is not renamed.</li>
     <li>The album's title and artist are typed above the list.</li>
     <li><kbd>⌫</kbd> removes the song from the album. The file is not touched, and <kbd>⌘Z</kbd> brings the song back.</li>
   </ul>
   <h3>The figures</h3>
   <p>The <b>gap</b>, the <b>level</b>, the <b>fades</b> and the <b>trims</b> are changed the same way in the list and in the panel: by dragging up and down —with <kbd>⇧</kbd>, ten times finer—, or by clicking and typing. A double-click returns them to their factory value.</p>
   <h3>Level</h3>
   <p>A song's level, in dB, raises or lowers the whole song within the album. It is there to make them all seem equally loud without going back to the mix.</p>
   <h3>Replacing the audio</h3>
   <p><b>Replace…</b>, in the panel, puts another file in the place of the one that was there: a corrected mix, for instance. The song keeps its position, its name, its level, its effects, its gap, its fades and whatever was trimmed at either end.</p>
   <h3>Splitting</h3>
   <p><b>Song ▸ Split at playhead</b> (<kbd>⌘E</kbd>) makes two songs out of one, joined with nothing in between: going from one to the other, the cut is not heard. It is what you need for a live show or a side of a cassette in a single file. The playhead has to be outside the fades.</p>
   <h3>If the audio is missing</h3>
   <p>A song whose file cannot be found shows in red, with <b>Audio missing</b> and the name of the file it was. It takes up its place and makes no sound. <b>Replace…</b> gives it another one.</p>` },
  'dusking-proyectos': { t: 'Songs that are DAWning projects', busca: 'dusking project projects dawning send refresh update mix changed up to date status open in dawning round trip master limiter without its master previous mix version loop',
    h: `<p>A song can be an audio file or a <b>DAWning project</b>. One that is a project plays its mix, just as if it had been exported, and knows where it came from: from DUSKing you open it again in DAWning, change it, save it, and the song is brought up to date without losing anything done on the album.</p>
   <h3>Bringing them in</h3>
   <ul>
     <li><b>From DUSKing</b>, with <b>File ▸ Add DAWning projects…</b> (<kbd>⇧⌘I</kbd>): it lists those in the <b>Proyectos</b> folder and those you have opened elsewhere, and you can choose several. They are also in the browser, under <b>DAWning projects</b>, to drag onto the list or the timeline, and they can be dropped from the computer: the <b>Project</b> folder, a <code>.dawnpack</code> or a <code>.dawning</code>.</li>
     <li><b>From DAWning</b>, with <b>File ▸ Export ▸ Send to DUSKing…</b> (<kbd>⇧⌥E</kbd>): the mix of the project you have open goes in at the end of the album. If it was already there, it does not go in twice: it is brought up to date. If DUSKing is closed, it opens; in Chrome, with one more click.</li>
   </ul>
   <p>The mix is made in the background, with the project's instruments, effects and plugins. You can go on working and listening meanwhile; the song shows how far it has got, and clicking that figure stops it. In Chrome, AU, VST and CLAP plugins are silent, and DUSKing says so: they need the application.</p>
   <h3>The Status column</h3>
   <ul>
     <li><b>Audio</b> — it is an audio file. A click offers to change it for a project.</li>
     <li><b>Up to date</b> — the last thing you saved is playing. A click opens its menu.</li>
     <li><b>Changed</b> — you have saved the project in DAWning after this mix. A click refreshes it.</li>
     <li><b>Missing</b> — the project has been moved or deleted. The song keeps playing the mix it has. A click asks where it is, or leaves it as audio.</li>
     <li><b>No access</b> — only in Chrome, which asks again when reopened. A click gives permission.</li>
   </ul>
   <h3>Changing the mix</h3>
   <ol>
     <li>Select the song and press <b>Open in DAWning</b> (<kbd>W</kbd>). If there is anything unsaved there, DAWning asks first.</li>
     <li>Change what you need and save with <kbd>⌘S</kbd>.</li>
     <li>Back in DUSKing, the song says <b>Changed</b>. Click it, or <b>Refresh</b> above the list (<kbd>⇧R</kbd>), which brings up to date all those that have changed.</li>
   </ol>
   <p>The song keeps its position, its name, its level, its effects, its gap, its fades and whatever was trimmed at either end, even if the new mix is longer or shorter. With <b>Song ▸ Refresh by themselves on saving in DAWning</b> not even the click is needed.</p>
   <p>The earlier mix is not lost: <b>Previous mix</b>, in the panel, goes back to it, and again, to the new one. It is the way to compare the two in their place on the album.</p>
   <h3>With its master or without it</h3>
   <p>A project arrives as it sounds in DAWning, with the effects on its master. If there is a limiter there, the mix arrives already squeezed and leaves little room for DUSKing's effects; the panel and the send dialog warn you. Under <b>The mix</b>, in the panel, <b>Without its master</b> makes it again without those effects —the master's level does stay—, so that mastering is done here. The project is not touched.</p>
   <p>When sending from DAWning you choose the same, and also whether the whole project goes or only the loop.</p>
   <div class="gnota">If the project has unsaved changes, <b>Send to DUSKing</b> offers to save it first. Do: DUSKing compares the song with what is saved. A project that has never been saved goes in as an audio file, and cannot be opened from there.</div>` },
  'dusking-linea': { t: 'Gaps, crossfades, fades and trims', busca: 'dusking timeline gap silence pause space between songs crossfade cross fade overlap curve equal power linear exponential trim start end zoom',
    h: `<p>The timeline shows the whole album, with the songs alternating between two lanes so that overlaps can be seen. It has the ruler at the top and, at the bottom, a strip with the <b>level of the whole album</b>, which shows at a glance which song is louder and lets you move around.</p>
   <h3>The gap</h3>
   <p>A song's gap is the silence between the end of the previous one and its start. A new album puts <b>2 seconds</b> between them all. That value is the <b>Gap between songs</b>, above the timeline: changing it changes every song that has no gap of its own.</p>
   <p>To give a song its own, drag it on the timeline, type its figure in the list or nudge it with <kbd>←</kbd> and <kbd>→</kbd>, a tenth of a second at a time, or a hundredth with <kbd>⇧</kbd>. The ones after it move along. While dragging it sticks to <b>0</b> and to the album's gap; with <kbd>⌘</kbd> it does not stick. Double-clicking the figure returns it to the album's gap.</p>
   <p>The first song can have a silence before it too.</p>
   <h3>The crossfade</h3>
   <p>If the gap goes below zero, the song starts before the previous one ends: that is a <b>crossfade</b>, and it lasts as long as they overlap. Make one by dragging the song to the left until it goes into the one before, or by typing a negative gap —<b>−3</b>, or <b>c3</b>—. The list reads <b>Cross 3 s</b>.</p>
   <p>While there is a crossfade, it sets the fade-out of one song and the fade-in of the other. The ones they had are kept, and come back when it is removed. There are never three songs sounding at once.</p>
   <h3>The curves</h3>
   <ul>
     <li><b>Equal power</b> — the sum sounds equally loud throughout the crossfade. It is the factory one, and nearly always works.</li>
     <li><b>Linear</b> — a straight line. Good when the two songs are very alike: the same live show, the same ambience.</li>
     <li><b>S-shaped</b> — like the linear one, but it starts and ends slowly.</li>
     <li><b>Exponential</b> — drops quickly and leaves a long tail. The one for endings that drift away.</li>
   </ul>
   <p>The curve for every crossfade is chosen above the timeline. The one for a single crossfade, in the panel of the song that comes in or by right-clicking the crossfade.</p>
   <h3>Fades and trims</h3>
   <ul>
     <li>The <b>handles</b> at the top corners of each song make the fade-in and the fade-out. Right-clicking them chooses the curve, and a double-click removes them.</li>
     <li>The <b>edges</b> trim: the spare silence at the front, the noise in the last tail. Double-clicking an edge removes its trim. The file is never touched.</li>
     <li>With <kbd>⇧</kbd>, dragging is ten times finer, and the bubble gives the figure.</li>
   </ul>
   <h3>Moving around</h3>
   <ul>
     <li><kbd>⌘</kbd> and the wheel zoom in and out where the mouse is; the wheel alone moves sideways. So do <kbd>+</kbd> and <kbd>−</kbd> for zooming.</li>
     <li><kbd>F</kbd> shows the whole album and <kbd>⇧F</kbd> only the selected song.</li>
     <li>A click on the ruler or on an empty space takes the playhead there. A double-click on a song plays it from that point.</li>
   </ul>` },
  'dusking-automatizacion': { t: 'Automation', busca: 'dusking automation automate curve points envelope level volume pan knob effect song master lane record arm stretch segment timeline riding fader',
    h: `<p>A fixed level is not always enough: a chorus that is too much, an ending that needs a lift, a filter that opens little by little. For that, each song and the master have their <b>curves</b>, which move the level, the pan or any knob in their effects while the album plays.</p>
   <p><b>Automation</b>, above the timeline (<kbd>⇧A</kbd>), shows them: each song's on top of it, with its waveform dimmed behind, and below them all the <b>master</b>'s, along the whole album. While they are showing, songs are moved and trimmed from the strip with their name.</p>
   <h3>Choosing what moves</h3>
   <p>Next to the song name is the parameter you are looking at. Click it for the list: the ones that already have a curve, <b>Level</b>, <b>Pan</b> and the knobs of each effect in its chain. You can also get there from the <b>Devices</b> panel: right-click a knob and choose <b>Automate it in the timeline</b>. In the chains, a dot marks the effects that have an automated knob.</p>
   <h3>Drawing</h3>
   <ul>
     <li><b>One click</b> adds a point. The first one adds another at the start, so that what comes before stays as it was.</li>
     <li><b>Dragging a point</b> moves it between its neighbours. It snaps to the playhead, to the edges of the song and to the value next to it; with <kbd>⇧</kbd> it moves ten times finer and does not snap.</li>
     <li><b>Dragging the line</b> raises or lowers the segment between two points.</li>
     <li><b>Dragging with <kbd>⇧</kbd></b> marks a stretch. After that, dragging inside it raises or lowers everything it holds, and what is outside stays the same.</li>
     <li><b>Double-clicking</b> a point, or <kbd>⌥</kbd> and a click, removes it. The right button lets you type its exact value or delete the whole curve.</li>
     <li>With a point or a stretch selected, the <b>arrows</b> fine-tune it, <kbd>⌫</kbd> removes it and <kbd>Esc</kbd> lets go of it.</li>
   </ul>
   <h3>Recording it while it plays</h3>
   <p>The button in the top bar with a curve and a dot (<kbd>⇧F9</kbd>) gets it ready. Press play and move the level of a song, the level of the master or a knob in their effects, with the mouse or with a controller: whatever you do is written down, and when you stop it appears drawn. The <b>Monitor</b> chain is not automated, because it is not part of the album.</p>
   <h3>Each curve goes with its song</h3>
   <p>When you change the order, a gap or a trim, each song's curve travels with it, and so does its stretch of the master curve: moving a song does not change how the others sound. Trimming deletes no points; they come back when you remove the trim. When you split a song, each half keeps its own.</p>
   <h3>Level with a curve</h3>
   <p>When the level of a song has a curve, its number turns pink and shows its value at the start. Moving it raises or lowers the whole curve by the same amount. The waveform, the strip at the bottom, the measured loudness and what you publish already take it into account.</p>` },
  'dusking-escuchar': { t: 'Listening to the album', busca: 'dusking listen play joins transition between songs repeat loop previous next counter live gapless no gaps',
    h: `<ul>
     <li><kbd>Space</kbd> plays and stops. At the end of the album it stops by itself, and if the playhead is at the end, it starts from the beginning.</li>
     <li><kbd>⌘←</kbd> goes to the start of the song and, if you are already there, to the previous one. <kbd>⌘→</kbd> goes to the next. <kbd>↖</kbd> and <kbd>↘</kbd> go to the start and the end of the album.</li>
     <li><kbd>L</kbd> repeats the song the playhead is in.</li>
     <li>In the panel, <b>Listen</b> plays the song from its start, and <b>Hear the join</b>, only the passage from the previous one.</li>
   </ul>
   <h3>Hearing the joins</h3>
   <p>It is the short way to go over an album. With <kbd>U</kbd>, or the button above the timeline, DUSKing plays the last six seconds of a song, its gap or its crossfade and the first six of the next, and jumps to the join that follows, up to the last. It starts with the first one after the playhead. <kbd>U</kbd> again stops it.</p>
   <h3>Songs that run on</h3>
   <p>With the gap at <b>0</b>, two songs are joined sample to sample: no hole, no hidden fade and no click if the audio is continuous. Where you have trimmed there is a four-millisecond way in and out, so that the cut is not heard.</p>
   <h3>Everything can be changed while it plays</h3>
   <p>Moving a song, changing a gap or trimming does not stop playback.</p>` },
  'dusking-efectos': { t: 'Effects', busca: 'dusking effects plugins chain insert song master monitor limiter equaliser eq compressor au vst vst3 clap devices console 1 softube on-screen display osd fader channel mute solo floating window open interface click',
    h: `<p>The <b>Effects</b> column has three chains, in the order they sound:</p>
   <ul>
     <li><b>Song</b> — that of the song selected in the list. It affects that one only: the equaliser this song needs and the others do not.</li>
     <li><b>Master · all songs</b> — that of the whole album. This is the place for the compressor that ties it together and the limiter that sets the ceiling.</li>
     <li><b>Monitor · not published</b> — for your speakers only: the correction for the room or for a pair of headphones. Neither the meters nor what gets published goes through it.</li>
   </ul>
   <p>They take DAWning's effects, the <b>AU</b>, <b>VST</b>, <b>VST3</b> and <b>CLAP</b> plugins the application has, and your saved chains and presets. They do not take instruments or MIDI devices, which have nothing to play on an album.</p>
   <h3>Adding, ordering and removing</h3>
   <ul>
     <li>Drag an effect from the browser onto the card you want, or select the card with a click and double-click the effect. The dotted space on each card opens the effects in the browser.</li>
     <li>The light on each effect turns it on and off. Drag them to change the order, and <b>✕</b> removes them.</li>
     <li>The figure on the right of the card is the level, which comes <b>after</b> the effects: the song's and the album's.</li>
   </ul>
   <h3>The window of each effect</h3>
   <p>A click on an effect in the column opens its window. If it is an <b>AU</b>, a <b>VST</b> or a <b>CLAP</b>, it is the plugin's own; if it is one of DAWning's effects, a floating window with its controls.</p>
   <ul>
     <li>Several can be open at once, from different songs too: the top of each one says which song it belongs to, and they stay there when you select another.</li>
     <li>Move them by the bar at the top and close them with <b>✕</b> or <kbd>Esc</kbd>. Another click on the effect brings its window to the front.</li>
     <li>If a plugin could not be loaded, the click opens its DAWning panel, which says why.</li>
   </ul>
   <h3>The controls of the whole chain</h3>
   <p>The <b>Devices</b> tab, at the bottom, shows the controls of the selected chain, just as in DAWning. Right-click an effect ▸ <b>Show it in Devices</b> takes you to its own. An effect that is in its window leaves only its place there, with <b>Bring it here</b>. <kbd>D</kbd> goes from the timeline to the devices and back; double-clicking the title of a card opens them too. When you select another song, the panel moves to its devices without changing tab.</p>
   <h3>Console 1</h3>
   <p>With a <b>Console 1</b> on the album, Softube's <b>On-Screen Display</b>, the Console 1 Channel and the Console 1 Fader follow the window you work in: when you move to DUSKing they show the songs, the master and the Monitor, and when you go back to DAWning, its tracks. The change takes about a second. If you move to another program they stay where they were; with no Console 1 on the album, they always belong to DAWning.</p>
   <ul>
     <li>Use the <b>VST3</b> version of Console 1: it is the one that tells the On-Screen Display which song it is on. The <b>AU</b> sounds the same, but may not show up on its strip.</li>
     <li>Selecting a strip selects that song in the list. Its volume and pan are the song's.</li>
     <li><b>Mute</b> and <b>Solo</b> are for listening only: they show as a badge in the list, a click on it removes them, and they do not count when you publish.</li>
     <li>The settings are DAWning's, in <b>MIDI ▸ Control Surfaces</b>, and apply to both windows.</li>
   </ul>
   <h3>Fades and crossfades</h3>
   <p>Fades come <b>before</b> the song's effects, so a compressor notices them. In a crossfade both chains sound at once, each with its own song, and both go into the master. Effects that take time are compensated for: the songs do not move.</p>
   <p>When you <b>split</b> a song, both pieces keep its effects, and from then on each one has its own.</p>` },
  'dusking-escucha': { t: 'The Monitor: Mono, Dim, No effects and Match level', busca: 'dusking monitor listen mono dim bypass no effects compare before after match level gain match speakers headphones room correction',
    h: `<p>The four <b>Monitor</b> buttons, on the top bar, change what you hear and nothing else. What gets published and what the meters say stay the same.</p>
   <ul>
     <li><b>Mono</b> (<kbd>M</kbd>) — both sides summed, to hear what gets lost on a single speaker.</li>
     <li><b>Dim</b> (<kbd>A</kbd>) — 20 dB less, to talk over it or to check what can still be heard when quiet.</li>
     <li><b>No effects</b> (<kbd>S</kbd>) — the songs just as they came in, with their levels —the ones on their curves too—, fades and crossfades and without the effects of any chain on the album. The change is immediate and at the same point, because the effects do not stop.</li>
     <li><b>Match level</b> (<kbd>N</kbd>) — whatever sounds louder nearly always seems better. With this button, the version with effects, the one without them and the reference all sound equally loud, so you compare what the effects do and not how much they turn up. It brings down whatever is above; it never turns anything up.</li>
   </ul>
   <p>To match them it measures what has played in the last six seconds: when you turn it on, it takes one or two to find the point.</p>` },
  'dusking-medidores': { t: 'The meters', busca: 'dusking meters analyser spectrum octaves thirds notes fft curve segments waterfall sonogram spectrogram range hold average k-20 k-14 k-12 katz ebu r128 rms peak clip stereo goniometer vectorscope correlation level loudness lufs integrated short-term momentary true peak dbtp range lra floating window',
    h: `<p>The panel on the right measures the album as it plays. At the top you choose what it looks at:</p>
   <ul>
     <li><b>Master</b> — what will be published, with all the effects.</li>
     <li><b>Song</b> — the songs with their effects, before the master's.</li>
     <li><b>Reference</b> — a song of yours to compare with (see <b>The loudness of the album</b>).</li>
   </ul>
   <h3>What there is</h3>
   <ul>
     <li><b>Spectrum</b> — how much there is in each region, from 20 Hz to 20 kHz. The dotted line is the album average. With the album stopped it shows the average of the <b>selected song</b>, so you can go from one to another and see which one stands apart. There are eight ways to see it (below).</li>
     <li><b>Level</b> — two long bars with five scales (below).</li>
     <li><b>Stereo</b> — the picture of both sides: a vertical line is mono, and the wider it is, the more stereo. Below it, the <b>correlation</b>: near +1 nothing is lost when summed to mono; below 0, something is.</li>
     <li><b>Loudness · last 60 s</b> — the thick line is the short-term, over three seconds; the thin one, the momentary. The green line is the target.</li>
     <li><b>Integrated</b> — the loudness of everything that has played since you pressed play. Green when it is less than 1 dB from the target.</li>
     <li><b>True peak</b> — the highest peak, counting what lies between samples, in dBTP. Above −1, the file may clip when a streaming service compresses it.</li>
     <li><b>Short-term</b>, <b>Range</b> —the distance between quiet and loud, in LU— and <b>Peak/avg</b>: the lower it is, the more squeezed the sound.</li>
   </ul>
   <p>The figures follow ITU-R BS.1770 and EBU R 128. <b>Reset</b> (<kbd>R</kbd>) starts measuring again from that moment.</p>
   <h3>The views of the spectrum</h3>
   <p>Choose them in the row below it. Move the mouse over the drawing to read the frequency, the note and the level of whatever is under it.</p>
   <ul>
     <li><b>Curve</b> — one line, in twelfths of an octave.</li>
     <li><b>Octaves</b> and <b>Thirds</b> — ten and thirty-one bars: the balance at a glance.</li>
     <li><b>Notes</b> — one bar per note, with the black keys dimmer. It tells you what pitch the kick, the bass or a feedback tone is at.</li>
     <li><b>FFT</b> — every line of the analysis, not added up: to find a hum or a stray tone. Here the top end falls away more than in the others, because each band has more lines in it.</li>
     <li><b>Segments</b> — columns of lights, a sixth of an octave each.</li>
     <li><b>Waterfall</b> — the curves of the last three seconds, one behind another: you see how long each region takes to die away.</li>
     <li><b>Sonogram</b> — time runs down, with the present at the top, and the level is the colour.</li>
   </ul>
   <p>On the right, three lists. The first sets <b>how far down</b> the scale goes, from −48 to −144 dB. <b>Hold</b> leaves the highest point of each band marked for one, three or ten seconds, or until you reset. The <b>average</b> sets how much time is gathered: with <b>No average</b> you see every hit, and with <b>Full average</b>, the average of everything that has played since you pressed play, which stays in view when you stop. The waterfall and the sonogram have neither hold nor average, and they stand still when you stop so that you can look at them.</p>
   <p>Right-click the drawing to choose the <b>slope</b>, which lifts the top end so that an ordinary mix comes out more or less flat —the figures under the mouse are still the true ones—, and the <b>length analysed</b>: the longer it is, the more detail in the lows; the shorter, the faster it responds.</p>
   <h3>The level scales</h3>
   <ul>
     <li><b>Peak/RMS</b> — in dBFS. The solid part is the average of the last 300 ms; the pale one, the peak, and the line, the highest of the last two seconds.</li>
     <li><b>K-20</b>, <b>K-14</b> and <b>K-12</b> — Bob Katz's K-System. 0 is the average level you work at, 20, 14 or 12 dB below the ceiling: K-20 for music with wide dynamics, K-14 for most of it, K-12 for radio. Green up to 0, orange up to +4 and red from there on, which is for the loudest moments.</li>
     <li><b>EBU R128</b> — the momentary (<b>M</b>, 400 ms) and the short-term (<b>S</b>, 3 s) loudness, in <b>LUFS</b> or in <b>LU</b>, counting from the −23 LUFS of the standard. The green line is the target of the album.</li>
   </ul>
   <p>To the right of the bars, the highest since you pressed play and the present value. <b>CLIP</b> lights up if any sample goes over 0 dBFS; a click or <b>Reset</b> puts it out.</p>
   <h3>In another window</h3>
   <p><b>Window ▸ Meters in their own window…</b> takes them out, to put them on another screen. <b>In a floating window…</b> keeps them above all the others. Closing it puts them back. In a narrow window the meters are the third tab of the effects column.</p>
   <h3>On the iPad or the iPhone</h3>
   <p><b>TouchDAWn</b> shows the album —the songs, the timeline and the meters— on an iPad or an iPhone, and from there you play it and choose what is measured. Connect it in <b>Window ▸ TouchDAWn…</b> (see <b>TouchDAWn</b>, in Control Surfaces).</p>` },
  'dusking-sonoridad': { t: 'The loudness of the album', busca: 'dusking loudness lufs measure column target streaming spotify apple music reference compare song level volume match songs',
    h: `<h3>The LUFS column</h3>
   <p>The list gives the integrated loudness of each whole song, with no need to play it. Leave the mouse over it to see the true peak and the range too. A figure in red is a song whose true peak goes over 0.</p>
   <ul>
     <li>A song <b>without effects</b> is measured by itself when you add it, and again when its level, its fades or its trims change.</li>
     <li><b>With effects</b>, its own or the master's, the whole song has to be worked out. Ask for it with the <b>Measure</b> button above the list, by clicking the figure, or with <b>Song ▸ Measure the loudness</b>. Meanwhile you see the last measurement, dimmed. You can go on working while it measures, and another click stops it.</li>
   </ul>
   <p>The song panel adds the highest short-term, and the album panel gives the integrated loudness and the true peak of the whole album. The strip at the bottom of the timeline draws the loudness of all the songs, with a dotted line at the target: it is the quick way to see which one sticks out.</p>
   <h3>The target</h3>
   <p>The <b>Target</b> button on the meters says what loudness you want the album to reach, and it is saved with it. It does not change the sound: it is the line you compare against. Five are ready —<b>−14</b> for streaming, <b>−16</b> for Apple Music, <b>−23</b> and <b>−24</b> for television, <b>−8</b> for a dance floor— and <b>Other…</b> lets you type one.</p>
   <h3>A reference</h3>
   <p>Drop onto the meters a song that sounds the way you want the album to sound, or press <b>Reference ▸ Add a reference…</b>. When you choose <b>Reference</b>, it plays instead of the album, which keeps running silently: go back to <b>Master</b> and you hear it wherever it has got to. The bar next to its name shows how far along it is, and you can drag it. With <b>Match level</b> on it sounds as loud as the song, which is the way to compare them.</p>
   <p>References are saved with the album but are not part of it: they are not on the timeline and they are not published.</p>` },
  'dusking-archivos': { t: 'Saving and opening an album', busca: 'dusking save open file extension .dusking folder mixes copy audio new recover automatic copy other folder',
    h: `<h3>Where it goes</h3>
   <p><b>File ▸ Save…</b> (<kbd>⌘S</kbd>) asks for the name and saves the album in the <b>DUSKing</b> subfolder of the DAWning folder (see <b>The DAWning folder</b>). Each album has its own folder, with this inside:</p>
   <ul>
     <li><b>&lt;Name&gt;.dusking</b> — the album: the order, the gaps, the crossfades, the trims, the levels, the effects and the target.</li>
     <li><b>Mezclas</b> — a copy of the audio files of the songs and the references, just as they came in, not converted, and the mixes of the DAWning projects: the one playing and the one before.</li>
     <li><b>Portada.jpg</b> or <b>Portada.png</b> — the cover, if there is one.</li>
     <li><b>Publicado</b> — what has been published, unless another folder was chosen.</li>
   </ul>
   <p>That is why the folder can be taken whole to another computer or to a backup, and the files the songs came from can be moved or deleted and the album keeps playing. If you have not created the DAWning folder yet, or if you choose <b>To another folder…</b>, the album is saved where you say. <b>File ▸ Save to another folder…</b> makes a copy and carries on working in it.</p>
   <p>When you replace a song's audio, or remove it, its file stays in <b>Mezclas</b>, in case it is the only one you have. <b>File ▸ Remove unused audio…</b> shows the ones the album no longer uses and deletes them if you want. The ones it has had since you opened it stay, so that you can undo.</p>
   <h3>Opening</h3>
   <p><b>File ▸ Open album…</b> (<kbd>⌘O</kbd>) shows the albums in the DUSKing folder, the last one saved at the top, and those you have opened elsewhere. <b>Another folder…</b> opens the one you choose: you have to choose the album's folder, not the file. You can also drop a <code>.dusking</code> on the window and, in the application, double-click it.</p>
   <h3>Automatic copy</h3>
   <p>It works as in DAWning: a few seconds after each change, the album and its audio are copied to the local database, and if it was closed last time with unsaved changes, DUSKing offers to recover them. DUSKing's copy and DAWning's are separate and do not overwrite each other. See <b>Not losing your work</b>.</p>
   <div class="gnota">Saving an album needs a browser that can write folders: Chrome, Edge or DAWning for Mac.</div>` },
  'dusking-datos': { t: 'The album details: title, ISRC, cover', busca: 'dusking details metadata tags id3 isrc upc ean barcode cover artwork artist songwriter composer year genre label copyright title number',
    h: `<p><b>File ▸ Album details…</b>, also on the album card, gathers what has to travel inside every published file: who made it, what it is called and its codes.</p>
   <h3>The album</h3>
   <ul>
     <li><b>Title</b> and <b>Artist</b>, the same ones above the list, and <b>Year</b>, <b>Genre</b>, <b>Label</b>, <b>Copyright</b> and <b>Comment</b>.</li>
     <li><b>UPC or EAN</b> — the barcode, twelve or thirteen digits. The last one is worked out from the others: if it does not match, the field turns red.</li>
     <li><b>The cover</b> — drop an image on the square or click it to choose one: JPEG or PNG. Its size is shown below, and whether it is square. Streaming services ask for 3000 × 3000. It is saved in the album folder as <b>Portada.jpg</b> or <b>Portada.png</b>, and a smaller copy goes inside the files.</li>
   </ul>
   <h3>Each song</h3>
   <ul>
     <li><b>Title</b>, and <b>Artist</b> only if it is not the album's: when empty, it shows in grey the one that will be used.</li>
     <li><b>Songwriters</b> — who wrote it.</li>
     <li><b>ISRC</b> — the code that identifies each recording, for example <code>ES-A1B-26-00001</code>: country, registrant, year and number. It can be typed with or without dashes. In red, one that is not valid or that another song already has.</li>
   </ul>
   <p><b>Number the missing ISRCs</b> starts from the last one you typed and keeps counting on the empty songs. The codes come from each country's ISRC agency or from your distributor: DUSKing does not make them up.</p>
   <p>Everything changed in this window is undone at once with <kbd>⌘Z</kbd>.</p>` },
  'dusking-publicar': { t: 'Publishing the album', busca: 'dusking publish export render separate songs wav aiff flac mp3 cue image cd streaming spotify distributor report pdf dither 16 bits 24 bits 44.1 sample rate lufs dbtp level target cancel folder published',
    h: `<p><b>Publish…</b>, the button on the top bar or <b>File ▸ Publish…</b> (<kbd>⇧⌘E</kbd>), delivers the finished album: the songs as separate files, the whole album as one, or both, and a report.</p>
   <h3>Three ready-made ways</h3>
   <ul>
     <li><b>Streaming</b> — the songs as 24-bit WAV at the album's sample rate: what digital distributors ask for.</li>
     <li><b>CD</b> — the album as a 16-bit, 44.1 kHz WAV with its CUE: for a pressing plant or a burning program.</li>
     <li><b>Listen</b> — the songs as 320 kbps MP3.</li>
   </ul>
   <p>They are a starting point: everything can be changed, and next time it remembers what you chose.</p>
   <h3>Separate songs</h3>
   <ul>
     <li><b>Format</b>, <b>Resolution</b> or <b>Quality</b>, and <b>Frequency</b> — WAV, AIFF, FLAC or MP3. They carry the <b>Album details</b> inside, with their ISRC and their cover.</li>
     <li><b>Split ▸ As on the album</b> — each file runs up to where the next one starts, with its gap after it. Played one after another they sound like the album, without a jump, even where two songs overlap.</li>
     <li><b>Split ▸ Each on its own</b> — each whole song, with its own fades, no gaps and nothing of its neighbour. It is what suits a single.</li>
     <li><b>Level</b> — <b>As it is</b>, <b>The album</b> at the loudness target, which moves them all by the same amount and keeps the differences between them, or <b>Each song</b> at the target. It only turns the level up or down: it does not compress or limit, and it stops before the true peak goes over −1 dBTP.</li>
     <li><b>Name</b> — number and title, with the artist in between, or the title only.</li>
   </ul>
   <h3>The album in one file</h3>
   <p>A single WAV, AIFF or FLAC with the whole album and, next to it, a <b>CUE</b>: a text file that says where each song starts, how long the gap before it is, its title, its artist and its ISRC. CD burning programs and many players read it.</p>
   <h3>Dither</h3>
   <p>The very quiet noise that avoids distortion when going down to fewer bits. <b>Flat</b> works for everything. <b>Shaped</b>, at 16 bits, moves it where it is hardest to hear. It is not added at 32 bits, nor in silences: they stay silent.</p>
   <h3>Worth a look</h3>
   <p>Below, DUSKing goes over the album before publishing: an ISRC that is not valid, a small cover, a song too short for a CD, a project that has changed since its last mix, a song that comes from an MP3. Whatever is marked with <b>!</b> needs fixing; the rest is for you to know, and does not stop you publishing. When it finishes it adds what is only known then: whether anything was clipped and which songs go over 0 or −1 dBTP.</p>
   <h3>Where it goes</h3>
   <p>To the <b>Publicado</b> folder, inside the album's, or to the one you choose with <b>Another folder…</b>. Each format goes in its own subfolder. Publishing again writes over it, and if files are left from another time —a song that used to have another name—, DUSKing says which ones and offers to remove them.</p>
   <p>While it publishes you can close the window and keep working: what comes out is the album as it was when you clicked <b>Publish</b>. The button at the top shows how far it has got, and clicking it lets you stop. No half-written files are left.</p>
   <h3>The report</h3>
   <p>A page with each song, its code, where it starts, its gap, its loudness, its range and its true peak, measured on the files just written; the loudness of the album drawn from start to finish, the list of files and the effects they carry. It is saved with them, and <b>File ▸ View the last report</b> opens it again. <b>Print or save as PDF…</b> is for sending it to whoever is going to press or distribute it.</p>
   <div class="gnota">With no effects, no fades and its level at 0 dB, a song published at the same sample rate and with the same bits, without dither, comes out identical to its file. If all the audio files have the same sample rate and there are no effects, the album is processed at theirs and nothing is converted.</div>` }
});
