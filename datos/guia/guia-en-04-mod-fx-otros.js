  'mod-que-son': { t: 'What a modulator is', busca: 'modulator family lefo modmax stepper peakmod datamod knobione randomer purple category',
    h: `<p>A <b>modulator</b> does not touch the signal: it lets it through untouched and what it does is <b>move controls</b>. Any control of any device on its track, and also the volume, the pan and the sends of its mixer strip.</p>
   <p>There are seven. Five carry the same <b>eight routes</b> —each one a destination and an amount— and move on their own:</p>
   <ul>
     <li><b>LeFou</b> — an LFO with eight shapes and a <b>Glitch</b> control that breaks the wave.</li>
     <li><b>ModMax</b> — a sixteen-step sequencer: it dictates a figure instead of drawing a wave.</li>
     <li><b>Stepper</b> — another sixteen-step sequencer, drawn on a 33-row grid instead of turning knobs.</li>
     <li><b>PeakMod</b> — the nineteen modulators of the Peaks module —envelopes, LFOs and sequencers—, fired by a clock.</li>
     <li><b>DataMod</b> — real-world data: a seismograph, a satellite's orbit, earthquakes, swell, the solar wind or the market of a cryptocurrency.</li>
   </ul>
   <p>The fifth, <b>KnobiOne</b>, does not move on its own: it is a <b>big knob</b> that you turn and that takes up to <b>sixteen</b> destinations at once, each with its own amount, as far as the edge of its travel.</p>
   <p>The sixth, <b>Randomer</b>, does not modulate: it is a die. It picks a device in the chain and, when you press <b>Roll</b>, moves its controls at random in one go. It is in the same family because it does what the others do —move other devices' controls— and by the same road.</p>
   <h3>Why they live in the audio chain</h3>
   <p>A modulator is inserted where audio effects are inserted, and it has its own family —in <b>purple</b>— but <b>not its own chain</b>. And that is not a convenience: it is the only thing that works.</p>
   <ul>
     <li>The audio chain exists on <b>audio tracks</b>, on <b>MIDI tracks</b>, on <b>returns</b> and on the <b>master</b>. The MIDI-effect chain only on MIDI tracks.</li>
     <li>A MIDI device <b>has no node</b>: the engine hands it a copy of its parameters per beat and it never touches the audio thread. There is nowhere to write to another device from.</li>
     <li>And reaching the <b>track's mixer</b> only makes sense where there is a mixer strip, which is on all of them.</li>
   </ul>
   <div class="gnota">Which is why a modulator's position in the chain does not change the signal: first or last, it does not modify it. What it does follow is the <b>timing</b> of the audio reaching that point: behind a device with latency —a look-ahead limiter, say— the modulator runs late by as much as that audio does, so whatever it moves lands in time with what is sounding there.</div>
   <h3>How they reach everything else</h3>
   <p>The modulation matrices of Raids, Surgeon and HarmOSC are <b>internal to their worklet</b>: they never leave their device. The only thing in DAWning that crosses that boundary is <b>automation</b>, and that is the path modulators use: the same destination table, the same keys and the same writer. That is why their destination drop-down shows exactly what the automation selector shows, grouped the same way.</p>
   <p>That sets a ceiling of <b>5 ms</b>, that is 200 times a second. For sweeps, vibratos, breathing filters and moving volumes it is plenty; above about 20 Hz it would step and you would hear it.</p>
   <div class="gnota">All but Randomer <b>add</b> to whatever the destination control says instead of replacing it, and if that control also has an <b>automation</b> lane, they add to whatever the lane says: automation draws the shape and the modulator makes it wobble.</div>
   <div class="gnota">Each route's <b>Amount</b> is measured in <b>control travel</b> and not in the parameter's units, so it carries the destination's own scale: on a filter cutoff —which is logarithmic— the sweep moves in <b>octaves</b> and sounds just as wide up top as down low.</div>
   <h3>What they do with the transport stopped</h3>
   <p>For LeFou, ModMax and Stepper there is one rule: <b>whatever is synced comes from the playhead's position, and whatever is free comes from running time</b>.</p>
   <ul>
     <li>What runs <b>to the tempo</b> —ModMax and Stepper always, LeFou on TO TEMPO— is tied to the transport by definition: on stop it sits <b>at the step or the phase that belongs where the playhead is</b>, and moving the playhead around the arrangement moves it along. It does not freeze where it was: its place is dictated by the bar.</li>
     <li>What runs <b>free</b> —LeFou on FREE— is tied to nothing, so it keeps going with the project stopped. That is what lets you dial it in by ear before recording.</li>
     <li><b>PeakMod</b> goes by its <b>gate</b>: with the clock on TO TEMPO the gate opens from the transport position, so with the project stopped there is no gate. Whatever runs on its own —an LFO— keeps running, and whatever waits to be fired —an envelope, the ball, a sequencer— stays where it was until you play again.</li>
   </ul>
   <div class="gnota">LeFou, ModMax, Stepper and PeakMod <b>run even with no destination set</b>: the playheads of ModMax and Stepper walk their steps, the dot on LeFou's display goes round and PeakMod's display keeps drawing what comes out from the moment you insert it. It has to, or the device would look dead until you assign it something — and what you are dialling in, the figure, the shape, the glitch, is dialled in by watching it.</div>`},

  'fx-randomer': { t: 'Randomer', busca: 'randomer random randomise randomize chance dice roll variation controls device',
    h: `<p>A <b>die</b> for another device's controls. You pick one from the track's chain —the instrument, an effect, a MIDI device or another modulator—, say how much chance you want and press <b>Roll</b>: every control of the chosen device moves to a new random value.</p>
   <h3>Amount</h3>
   <p>It says <b>how far</b> each control moves from where it is. At <b>0 %</b> nothing moves; at <b>100 %</b> each control can land anywhere in its travel. In between, each one draws a point in its travel and covers that share of the way towards it: at 10 % you get fine variations of the sound you had, and at 100 %, another sound.</p>
   <p>It is measured in <b>control travel</b>, like the modulators' routes: on a logarithmic control —a filter cutoff— the chance is spread in octaves, not in hertz.</p>
   <div class="gnota"><b>Switches and lists</b> —model, waveform, algorithm, filter type— are in too, and with a small amount they hardly ever jump: they need half a step of travel to change option. That is what lets you make fine variations without the instrument changing engine. If the new model has fewer options —a filter that is only low pass—, the rest are drawn from the ones it has.</div>
   <h3>What the die leaves alone</h3>
   <p>No <b>volume</b>, <b>output</b>, <b>gain</b> or dry/wet <b>mix</b>, and no <b>level</b>: not the device's, nor that of an oscillator, a band or a pad. Nor the pads' <b>choke</b> group. A roll changes the sound, but it does not blow up the level or silence anything, and the kit keeps cutting itself off the way you set it up. Nor does it touch what is not sound, such as the bars AuralBeats and AuralStep dump.</p>
   <p>Nor does it <b>rewire an instrument's modulation matrix</b>: each slot's <b>source</b> and <b>destination</b> stay as they were, and what gets drawn is its <b>amount</b> and its <b>multiplier</b>. So a roll varies how much and how fast each slot modulates, without changing what moves what.</p>
   <p><b>Analysers</b>, which make no sound, are not on the list, and neither is another Randomer.</p>
   <h3>Undo and automation</h3>
   <p>Each roll is <b>one undo step</b>: if you do not like one, <b>⌘Z</b> brings back the sound you had. If it comes out well, it stays, and it is saved with the project like any setting made by hand.</p>
   <h3>From a controller</h3>
   <p>The die can be assigned to a <b>button or a pad</b> on a MIDI controller, like any other button: with <b>Learn</b> on in the MIDI menu, press the die and then the pad. Each press is a roll, with its undo step and its notice, and the die on screen spins if it is in view.</p>
   <div class="gnota">The die writes the <b>control's value</b>. If that control has an <b>automation</b> lane, the lane rules during playback; if a <b>modulator</b> moves it, the modulator keeps adding on top of the new value.</div>
   <div class="gnota">Randomer <b>does not run</b>: it has no routes and no clock, and only does something when you press Roll. Where it sits in the chain makes no difference, and as long as it is not pressed it costs nothing.</div>`,
    notas: {
      dest: 'The device the die is rolled on: any in the track\'s chain —the instrument, its effects, its MIDI devices and the other modulators—, except analysers. If you remove it from the chain, the list warns that it has been lost.',
      cant: 'How far each control moves from where it is: at 0 % nothing moves and at 100 % it can land anywhere in its travel.'
    } },
  'fx-modmax': { t: 'ModMax', busca: 'modmax step sequencer modulation random dice glide destination direction alternate random',
    h: `<p>A sixteen-step <b>modulation sequencer</b> on a <b>4×4</b> grid. Each knob is a step, and what the sequence moves is up to <b>eight</b> controls of any device on the track, or the volume, the pan and the sends of its mixer strip. It is LeFou's rhythmic sibling: where that one draws a wave, this one dictates a figure.</p>
   <h3>Each knob is a step, and a switch too</h3>
   <p>A step is <b>dragged</b> to set its value and <b>pressed</b> to switch it on or off, like the encoder on a drum machine. What tells the two apart is whether the pointer moved: without that threshold it could not be done, because any real press drags the mouse a couple of pixels.</p>
   <p>A step that is off is a <b>rest</b>: it does not modulate and the destination stays wherever its own control says. And it <b>keeps its value</b>, which is exactly what lets you punch a hole without losing what was there. You can see it because its arc dims and the figure fades.</p>
   <div class="gnota">The value is <b>bipolar</b>: centred it does not modulate, to one side it pulls the destination down and to the other it pushes it up. It is the same as LeFou, so the two mix without having to keep two different rules in mind.</div>
   <h3>Length, rate and glide</h3>
   <p><b>Steps</b> says how many it uses, from 2 to 16: the spare ones fade out in the grid and do not sound, but they stay there with their value, waiting. A length that does not divide the bar —five, seven, eleven— shifts the figure against the beat, and that is what gives you sequences that take a long time to come round again.</p>
   <p><b>Direction</b> says which way it runs through the cycle: <b>FORWARD</b>, <b>REVERSE</b>, <b>ALTERNATE</b> —out and back without repeating the ends— and <b>RANDOM</b>, which shuffles the order of the steps, but always the same way: two passes over the same bar give the same sequence, and what gets exported is what you hear. The grid's playhead lights the step that is sounding, whichever way it goes.</p>
   <p><b>Division</b> is how long a step lasts, from four bars to 1/32 with their triplets. <b>Glide</b> rounds the jump from one value to the next: at zero every step lands abruptly; turn it up and the sequence becomes a line that curves.</p>
   <div class="gnota">It is <b>tempo-synced and nothing else</b>, on purpose. A step sequencer is rhythmic by nature and a hertz control would be one more knob for a rare case. The step <b>always</b> comes from the transport position and not from a counter: jumping around the arrangement lands where it should, two passes over the same bar give the same sequence, and with the project <b>stopped</b> it sits on the step that belongs <b>where the playhead is</b> — moving it around the arrangement moves the sequencer along.</div>
   <h3>Random</h3>
   <p>The <b>Random</b> button —the one with the dice— rolls the <b>value of all sixteen</b> knobs and <b>which ones stay on</b>. The <b>length is left alone</b>: that one you chose. The density of on-steps is 72 %, judged by what it sounds like: at 50 % you get sequences so full of holes they say nothing, and with everything on the button would only move knobs.</p>
   <div class="gnota">Here the randomness <b>is</b> real randomness, unlike LeFou's Glitch. This is not a shape that has to repeat on every pass: it is a roll that gets saved in the project and stays. If one comes out well, it stays; if not, roll again. And <b>⌘Z</b> brings back the previous one.</div>
   <h3>The destinations</h3>
   <p>The same eight as LeFou and the same list: every control of every device on the track, their pads, and the mixer's volume, pan and sends. Each route's <b>Amount</b> is measured in <b>control travel</b>, so on a logarithmic destination —a filter cutoff— the sequence moves in <b>octaves</b> and sounds just as wide up top as down low.</p>
   <div class="gnota">One ModMax can drive a filter cutoff, the pan and a send at once, each with its own amount and sign: negative runs the same figure the other way. Two identical routes with opposite signs are a crossfade.</div><div class="gnota">Each route also carries its <b>multiplier</b>, right after the destination: it runs through the same sequence at <b>÷8 … ×8</b> of its rate —at ×2, two steps per Division; at ÷2, one step every two—, starting from the same place. So the same figure can move one control in sixteenths and another in quarter notes. Glide is still a time, so with a high multiplier it rounds off more. The grid’s playhead shows the sequence at ×1. Changing the multiplier while playing makes that route jump to another step.</div>`,
    notas: {
      div: 'How long a step lasts, from four bars to 1/32 with their triplets.',
      pasos: 'How many steps the sequence uses, from 2 to 16. The spare ones fade and do not sound, but keep their value. A length that does not divide the bar shifts the figure against the beat.',
      dir: 'Which way it runs through the cycle. ALTERNATE goes out and back without repeating the ends; RANDOM shuffles the order, but always the same way.',
      glide: 'Rounds the jump from one value to the next. At zero every step lands abruptly; turn it up and the sequence becomes a curved line.',
      p1: 'The step\'s value. It is bipolar: centred it does not modulate, to one side it pulls the destination down and to the other it pushes it up. There are sixteen identical ones, and you PRESS to switch the step on or off.',
      on1: 'Whether the step sounds. A step that is off does not modulate and keeps its value, which is what lets you punch a hole without losing what was there. Press its knob to switch it on. There are sixteen identical ones.',
      r1d: 'The route\'s destination. It offers the same list as automation: every control of every device on the track, their pads, and the mixer\'s volume, pan and sends. There are eight identical routes.',
      r1a: 'How far this route moves its destination, measured in control travel: at 100 %, half the travel each way. It carries the destination\'s own scale, so on a logarithmic control it moves in octaves. It is bipolar: negative goes the other way. There are eight identical routes.',
      r1x: 'The route\'s multiplier: the rate at which it runs through the sequence, from ÷8 to ×8. There are eight identical routes.'
    } },

  'fx-datamod': { t: 'DataMod', busca: 'datamod real world data seismograph earthquakes satellites orbit waves swell tides space weather solar wind x-rays weather wind rain clouds air pollution tides tide gauge wikipedia edits planets moon sun astronomy retrograde internet live snapshot channels event threshold decay modulation destination',
    h: `<p>A modulator that moves controls with <b>real-world data</b>: the wave of a seismograph, the orbit of a satellite, the earthquakes of a region, the swell on a coast, the solar wind, the weather and air of a city, the tide in a harbour, the edits to Wikipedia or the motion of the planets. It takes four <b>channels</b> from a <b>source</b>, and its <b>eight routes</b> carry any of them to any control on the track, or to the volume, pan and sends of its mixer strip.</p>
   <h3>The sources</h3>
   <ul>
     <li><b>SEISMOGRAPH</b> — the signal of a seismic station, a few minutes late: the <b>Wave</b> as it is, its <b>Envelope</b> over one second, the <b>Background noise</b> over thirty, and the <b>Shaking</b>, the ratio of the two, which jumps when something arrives. The background of a station near the sea is mostly the swell hitting the coast.</li>
     <li><b>SATELLITES</b> — where a satellite is, seen from a <b>City</b>: Elevation above the horizon, Radial speed (coming closer or moving away), Latitude, Longitude, Azimuth, Distance, Altitude and whether it is <b>In shadow</b>. It is computed here from its orbital elements, so after the first request it needs no network.</li>
     <li><b>EARTHQUAKES</b> — those of the last week in a region: the <b>Magnitude</b> of each one, which jumps and falls with the Decay, the <b>Quakes per hour</b>, and the Depth and the Distance to the City of the latest one.</li>
     <li><b>SWELL</b> — one week back and one ahead, hour by hour, on a coast: Wave height, Period, Tide, Wind sea, Ground swell and its period, Direction, Water temperature and Current.</li>
     <li><b>SPACE WEATHER</b> — the last day, minute by minute, measured between the Sun and the Earth: Solar wind, Bz and total field, Density, Temperature, the Sun's X-rays and the Kp index.</li>
     <li><b>WEATHER AND AIR</b> — a city's, one week back and two days of forecast, every quarter of an hour: Temperature, Wind, Gusts, Rain, Humidity, Pressure, Clouds, Sun (the radiation reaching the ground), Wind direction, UV index, Air quality and what dirties it —particles, nitrogen dioxide, ozone—.</li>
     <li><b>TIDES</b> — what a tide gauge measures, every six minutes, over the last three days: the <b>Sea level</b>, the <b>Predicted tide</b> from the sky, the <b>Surge</b> —what wind and pressure add—, the Tide speed, and the harbour's Wind and Gusts. Eastport and Anchorage have some of the biggest tides in the world.</li>
     <li><b>WIKIPEDIA</b> — the edits to one wiki, or to all of them: Edits per minute, the <b>Edit size</b> —each one jumps and falls with the Decay—, Bytes per minute, New pages per minute, the Share of bots, and whether the wiki Grows or shrinks. IN TEMPO, the last thousand edits; LIVE, each edit the moment it is saved, some thirty a second across all wikis.</li>
     <li><b>PLANETS</b> — the Sun, the Moon and the planets seen from a <b>City</b>: Elevation, Phase (the lit part), <b>Apparent motion</b> —in degrees per day; negative when the planet goes backwards, retrograde—, Distance, Azimuth, Angle from the Sun, Ecliptic longitude (which zodiac constellation it is passing) and Radial speed. They are worked out here, with no network; IN TEMPO, two months either side of today; a short Span lets the days be heard.</li>
   </ul>
   <div class="gnota">DataMod asks public services that need no key for the data —they are all in the Credits—. The only thing sent is what was chosen —the station, satellite, region, harbour or wiki—; in WEATHER AND AIR, the position of the chosen city. In the other sources the City only goes into the sums, on your computer. The weather and swell forecasts are free for non-commercial use.</div>
   <h3>In tempo or live</h3>
   <p><b>IN TEMPO</b> runs through the series at the project's pace: the chosen <b>Span</b>, from <b>Start</b>, lasts <b>Length</b> bars, and repeats as a <b>LOOP</b> or goes back and forth with <b>BACK AND FORTH</b>. It follows the transport position, like a sequencer: every pass sounds the same, jumping in the arrangement lands where it should, and what is exported is what you hear. A day of swell in one bar, or a day of ISS orbits —fifteen laps— in sixteen bars.</p>
   <p><b>LIVE</b> plays at real speed what is happening now, with the delay the data arrives with, and asks again every so often: every half minute the seismograph, every minute the earthquakes, every five the space weather, every six the tide, every quarter of an hour the weather and every half hour the swell; Wikipedia arrives edit by edit and the planets need to ask for nothing. The swell and the space weather change as slowly as the sea and the Sun: live, that is what you hear.</p>
   <h3>The channels</h3>
   <p>Each channel, <b>A</b> to <b>D</b>, picks a variable of the source and shows its value in its units. Its <b>Smoothing</b> rounds off the jumps, up to about two seconds. The <b>Scale</b> says how it becomes control travel: <b>AUTO</b> stretches what is in the window being played —percentile 2 to 98—, so it always moves even when the sea is calm; <b>FIXED</b> uses a range with physical meaning —the wave from 0 to 8 m, the magnitude from 1 to 8—, and a calm day sounds calm. What spans several orders of magnitude —X-rays, density, bytes per minute— uses a logarithmic scale.</p>
   <div class="gnota">The channels are <b>bipolar</b>, like LeFou: the middle of their range leaves the destination where it is. Those that rest at the bottom —Magnitude, In shadow— go from 0 to 1.</div>
   <h3>Change and events</h3>
   <p>Besides A, B, C and D, a route can read <b>ΔA … ΔD</b>, what each channel has just changed —up when the data goes up, down when it goes down—, or <b>EVENT</b>: an envelope that jumps and falls with the <b>Decay</b>. In EARTHQUAKES each earthquake is an event, with its magnitude as height, and the <b>Threshold</b> is the minimum magnitude; in WIKIPEDIA, each edit, with its size as height, and the Threshold leaves out the small ones. In the other sources, an event is each time channel A crosses the Threshold upwards: the satellite rising over the horizon, the wave going past a certain height, the shaking arriving. The display marks events with a tick at the bottom.</p>
   <h3>Offline</h3>
   <p>The latest data is kept <b>inside the project</b>, so opening it without a network sounds the same. If a request fails, what was kept keeps playing and it tries again, further apart each time, up to every ten minutes; the status line says so. <b>Refresh</b> asks for the data now.</p>
   <div class="gnota">When <b>exporting</b>, DataMod does not touch the network: it reads what was kept. IN TEMPO, exactly what you hear comes out. LIVE, the last two minutes kept play at real speed, because what arrives tomorrow cannot be exported today.</div>
   <h3>The destinations</h3>
   <p>The eight routes are LeFou's, with a menu in front that says which <b>channel</b> each one reads. By default each route reads a different one —A, B, C, D, ΔA, ΔB, ΔC and EVENT—, so setting eight destinations already gives eight movements. The <b>Amount</b> is measured in control travel: at 100 %, the channel at full takes the destination half its travel up.</p>`,
    notas: {
      fuente: 'Where the data comes from: SEISMOGRAPH, SATELLITES, EARTHQUAKES, SWELL, SPACE WEATHER, WEATHER AND AIR, TIDES, WIKIPEDIA or PLANETS. Changing it sets the channels back to the first four variables.',
      lugar: 'The station, satellite, region, coast, city, tide gauge, wiki or body. SPACE WEATHER has a single place and does not show it.',
      obs: 'Where the sky is seen from (SATELLITES and PLANETS) or the distance to an earthquake is measured from (EARTHQUAKES).',
      modo: 'IN TEMPO runs through the series at the project\'s pace; LIVE plays what is happening at real speed.',
      ca: 'The variable the channel carries. The four channels, A to D, are chosen the same way.',
      sa: 'Rounds off the channel\'s jumps, up to about two seconds. Each channel has its own.',
      ea: 'AUTO stretches what is in the window being played; FIXED uses the variable\'s physical range.',
      largo: 'How many bars the Span lasts. IN TEMPO only.',
      ini: 'Where the Span starts in the series. If the Span would go past the end, it moves back.',
      tramo: 'How much of the series is played. At 100 %, all of it.',
      bucle: 'LOOP starts again at the end; BACK AND FORTH plays the span backwards and then forwards.',
      umbral: 'When there is an EVENT: the level channel A must cross upwards. In EARTHQUAKES, the minimum magnitude, 1 to 8; in WIKIPEDIA, the minimum size of an edit.',
      caida: 'How long the envelope of an EVENT and of the Magnitude takes to fall, in seconds of what you hear.',
      r1f: 'Which channel the route reads: A, B, C, D, their change ΔA … ΔD, or EVENT.',
      r1d: 'The control the route moves. The same list as automation. The eight routes are chosen the same way.',
      r1a: 'How much it moves it, from −100 to 100 % of control travel.'
    } },
  'fx-knobione': { t: 'KnobiOne', busca: 'knobione one knob macro big control slots destinations amount bipolar extreme controller',
    h: `<p>One <b>big knob</b> that moves up to <b>sixteen</b> controls at once —of any device on the track, or the volume, the pan and the sends of its mixer strip—, each by its own measure. It is a macro: one gesture, many changes. Unlike the other modulators, it <b>does not move on its own</b>: you move it, with the mouse, with a knob on a MIDI controller or with an automation lane.</p>
   <h3>The knob</h3>
   <p>It is <b>bipolar</b>, from −100 % to +100 %, and at the <b>centre</b> it is neutral: with the knob at zero no destination leaves whatever its own control says. To the right it pushes each destination in its slot's direction; to the left, the opposite way. It starts at the centre, and a <b>double-click</b> brings it back there.</p>
   <h3>The sixteen slots</h3>
   <p>Each slot is a <b>destination</b> and an <b>amount</b>, in four rows of four. The destination comes from the same list as automation: every control of every device on the track, their pads, and the mixer's volume, pan and sends. The amount is <b>bipolar</b> too, from −100 % to +100 %: negative, the slot goes against the big knob, so one turn can open a filter and lower a volume. A slot starts at +100 %: give it a destination and it responds.</p>
   <h3>How far it goes</h3>
   <p>What each slot moves is the <b>big knob times its amount</b>, counted on what the destination has <b>left</b> to its edge. With the knob at +100 % and the amount at +100 %, the destination lands <b>exactly on its maximum</b>, wherever it was; with the knob at −100 %, exactly on its minimum. Halfway, it covers that share of what is left: with the knob at +50 %, half the way to the top. It never overshoots and never falls short, and an amount of +50 % takes the destination, with the knob all the way up, halfway to its maximum.</p>
   <div class="gnota">It is counted in <b>control travel</b> and not in the parameter's units, so it carries the destination's own scale: on a filter cutoff —which is logarithmic— it moves in <b>octaves</b>.</div>
   <div class="gnota">Like the other modulators, it starts from whatever the destination control says: if that control has an <b>automation</b> lane, the starting point is what the lane says at that moment, and the big knob takes it from there towards the edge.</div>
   <h3>Moving it</h3>
   <p>The big knob is a parameter like any other: it can be <b>automated</b>, recorded with automation recording, <b>mapped</b> to a knob on a MIDI controller and moved from the MCP. What it moves reaches the destinations through the automation path, 200 times a second: it is for gestures and sweeps, not for modulating at audio rate.</p>
   <div class="gnota">Another modulator —a LeFou, say— can move the big knob, and you hear it; but on <b>export</b> KnobiOne reads its own automation lane and not what the other modulator does to it. To export that movement, record it first as automation of the knob.</div>`,
    notas: {
      k: 'The big knob. Bipolar: at the centre it moves nothing; at +100 % it takes each destination to the edge its amount points at, and at −100 %, to the opposite one. It starts at the centre and a double-click brings it back there.',
      r1d: 'The slot\'s destination. It offers the same list as automation: every control of every device on the track, their pads, and the mixer\'s volume, pan and sends. There are sixteen identical slots.',
      r1a: 'How far and which way the big knob takes this destination: at +100 %, with the knob all the way up, exactly to its maximum; at +50 %, halfway; negative, towards its minimum. It starts at +100 %. There are sixteen identical slots.'
    } },

  'fx-stepper': { t: 'Stepper', busca: 'stepper step sequencer grid draw rows modulation random dice glide direction destination',
    h: `<p>A sixteen-step <b>modulation sequencer</b> that you <b>draw</b>: a grid of <b>33 rows by 16 columns</b>. Each column is a step and the row you pick in it is its value. What the sequence moves is up to <b>eight</b> controls of any device on the track, or the volume, the pan and the sends of its mixer strip. It is ModMax's cousin: there each step is a knob you turn; here the whole figure is in view and you draw it in one gesture.</p>
   <h3>The grid</h3>
   <p><b>Row 17</b>, the centre one, is <b>neutral</b>: a step on it does not modulate and the destination stays wherever its own control says. Above it adds and below it subtracts: <b>row 33</b>, at the very top, is the positive maximum, and <b>row 1</b>, at the bottom, the negative maximum. That is sixteen steps either side, and each step is painted as a <b>bar</b> growing from the centre to its row, so the sequence reads like a curve. The rows halfway out —9 and 25— are marked a little stronger, for counting.</p>
   <p><b>Press</b> a cell to put that step on that row, and <b>drag</b> to draw: the curve follows the pointer from column to column, and if the pointer skips columns, the ones in between are filled in a straight line. With <b>⌥</b> held, whatever you touch goes back to the centre row. Each stroke is <b>one undo step</b>. Hovering over the grid, the tooltip says which step, which row and which value are under the pointer.</p>
   <div class="gnota">The value is <b>bipolar</b>, as in LeFou and ModMax, so the three mix without having to keep two rules in mind. A step that does not modulate has no switch: it is the centre row, which is what you see.</div>
   <h3>Length, direction, rate and glide</h3>
   <p><b>Steps</b> says how many it uses, from 2 to 16: the spare columns fade out and do not sound, but they keep what was drawn. A length that does not divide the bar —five, seven, eleven— shifts the figure against the beat.</p>
   <p><b>Direction</b> says which way it runs through the cycle: <b>FORWARD</b>, <b>REVERSE</b>, <b>ALTERNATE</b> —out and back without repeating the ends— and <b>RANDOM</b>, which shuffles the order of the steps, but always the same way: two passes over the same bar give the same sequence, and what gets exported is what you hear.</p>
   <p><b>Division</b> is how long a step lasts, from four bars to 1/32 with their triplets; out of the box, a sixteenth, so the sixteen steps are one bar of 4/4. <b>Glide</b> rounds the jump from one value to the next: at zero every step lands abruptly; turn it up and the sequence becomes a line that curves.</p>
   <div class="gnota">It is <b>tempo-synced and nothing else</b>, like ModMax. The step <b>always</b> comes from the transport position and not from a counter: jumping around the arrangement lands where it should, and with the project <b>stopped</b> it sits on the step that belongs <b>where the playhead is</b>. The column that is sounding is framed in the grid.</div>
   <h3>Random</h3>
   <p>The <b>Random</b> button —the one with the dice— rolls the row of all <b>sixteen steps</b>; roughly one in five lands on the centre row, so the figure has gaps. <b>Steps</b>, <b>Direction</b> and <b>Division</b> are left alone: those you chose. Each roll is saved in the project, and <b>⌘Z</b> brings back the previous one.</p>
   <h3>The destinations</h3>
   <p>The same eight as LeFou and ModMax, with the same list: every control of every device on the track, their pads, and the mixer's volume, pan and sends. Each route's <b>Amount</b> is measured in <b>control travel</b>: with the amount at 100 %, row 33 takes the destination half its travel up and row 1, half its travel down. On a logarithmic destination —a filter cutoff— the sequence moves in <b>octaves</b>.</p>
   <div class="gnota">Each route carries its <b>multiplier</b>, right after the destination: it runs through the same sequence at <b>÷8 … ×8</b> of its rate —at ×2, two steps per Division; at ÷2, one step every two—. So the same figure can move one control in sixteenths and another in quarter notes. Glide is still a time, so with a high multiplier it rounds off more. The grid frames the sequence at ×1, and changing the multiplier while playing makes that route jump to another step.</div>
   <div class="gnota">Each step is a parameter: it can be automated, recorded with automation recording and moved from the MCP. The grid shows what was drawn: if a step has an automation lane, the lane wins on playback and the grid keeps showing what was drawn.</div>`,
    notas: {
      div: 'How long a step lasts, from four bars to 1/32 with their triplets. Out of the box, a sixteenth: the sixteen steps are one bar.',
      pasos: 'How many steps the sequence uses, from 2 to 16. The spare columns fade and do not sound, but keep what was drawn.',
      glide: 'Rounds the jump from one value to the next. At zero every step lands abruptly; turn it up and the sequence becomes a curved line.',
      dir: 'Which way it runs through the cycle. ALTERNATE goes out and back without repeating the ends; RANDOM shuffles the order, but always the same way.',
      s1: 'The step\'s row, as a value from −16 to +16: the row is the value plus 17. 0 is the centre row and does not modulate; +16 is row 33 and −16, row 1. There are sixteen identical ones, and they are drawn on the grid.',
      r1d: 'The route\'s destination. It offers the same list as automation: every control of every device on the track, their pads, and the mixer\'s volume, pan and sends. There are eight identical routes.',
      r1a: 'How far this route moves its destination, measured in control travel: at 100 %, half the travel each way. It carries the destination\'s own scale, so on a logarithmic control it moves in octaves. It is bipolar: negative goes the other way. There are eight identical routes.',
      r1x: 'The route\'s multiplier: the rate at which it runs through the sequence, from ÷8 to ×8. There are eight identical routes.'
    } },

  'fx-lefo': { t: 'LeFou', busca: 'lefo lfo modulator glitch sync destination modulation matrix assign',
    h: `<p>A <b>standalone LFO</b> that moves up to <b>eight</b> controls at once: any control of any device on the track it sits on, and also the volume, the pan and the sends of its mixer strip. Eight shapes, tempo sync and a <b>Glitch</b> control that breaks the wave.</p>
   <h3>How it reaches the other devices</h3>
   <p>The modulation matrices of Raids, Surgeon and HarmOSC are <b>internal to their worklet</b>: they never leave their device. The only thing in the file that crosses that boundary is <b>automation</b>, and that is exactly the path LeFou uses: the same destination table, the same keys and the same writer. That is why the drop-down shows the same list as the automation selector, grouped the same way.</p>
   <p>That sets a ceiling: this path runs at <b>5 ms, 200 Hz</b>. For sweeps, vibratos, breathing filters and moving volumes, it is plenty. That is why the free <b>Frequency</b> reaches <b>20 Hz</b> and not 300 like Modulor's, which modulates inside its own worklet and never has to cross anything.</p>
   <h3>It adds, it does not replace</h3>
   <p>LeFou moves <b>around</b> whatever the control says: if the cutoff sits at 800 Hz, it swings around 800 Hz. And if that control also has an <b>automation</b> lane written, it swings around whatever the lane says at each point — automation draws the shape and LeFou makes it wobble. An LFO that overrode the panel's value would force you to adjust two things to hear one.</p>
   <div class="gnota">Each route's <b>Amount</b> is measured in <b>control travel</b>, not in the parameter's units: at 100 % it sweeps half the travel each way, that is the whole range end to end, wherever the control sits. And it carries the destination's own scale, so on a filter cutoff —which is logarithmic— the sweep moves in <b>octaves</b> and sounds just as wide up top as down low. It is the same reason Filtr's follower measures in cents and not in hertz. It is bipolar: negative moves the destination the other way, and two identical routes with opposite signs are a crossfade.</div>
   <h3>The Glitch</h3>
   <p>One single control, and what it does is not one thing but four that come in <b>by layers</b> as it rises, so the travel is monotonic in damage and does not change character halfway:</p>
   <ul>
     <li><b>Freeze</b>, from the start — the value locks for an instant and the movement stutters.</li>
     <li><b>Quantise</b>, from a quarter up — the output drops from 16 steps to 3 and the sweep becomes a staircase.</li>
     <li><b>Jump</b>, from just before halfway — some events throw the phase elsewhere in the cycle.</li>
     <li><b>Dropout</b>, over the last fifth — a few events silence the modulation entirely for a stretch.</li>
   </ul>
   <p>The glitch clock is a <b>grid of 16 slots per cycle</b> and not a continuous random: what comes out lands in musical places, which is the difference between an artefact and a mess.</p>
   <div class="gnota">The disorder <b>repeats</b>. It uses no real randomness: it comes from a hash of the seed and the slot, and the seed is the device's identifier. Two LeFous running at once break things differently; the same one breaks them identically on the second pass, tomorrow and in the export. Disorder that does not repeat cannot be mixed.</div>
   <h3>Sync and restart</h3>
   <p>With <b>TO TEMPO</b> the phase comes from the transport <b>position</b>, not from a counter: jumping around the arrangement lands where it should and two passes over the same bar give exactly the same movement. With <b>PER BAR</b> it also restarts on every bar.</p>
   <p>With the transport <b>stopped</b> both keep running, like a synth’s LFO, so you can dial it in by ear before recording: <b>FREE</b> at its hertz and <b>TO TEMPO</b> at the project tempo, starting from the phase that belongs where the playhead is. When you press play, TO TEMPO snaps back to the grid.</p>
   <p>If <b>two modulators —or two routes— go to the same control</b>, they add up: each one moves the control from wherever the other leaves it. And a modulator that is <b>switched off</b> moves nothing: its destinations go back to their value.</p>
   <div class="gnota">The display draws one cycle with the glitch <b>already applied</b>, using the same function the engine applies — what you see is what is applied, not a lookalike animation — and the amber dot is where the LFO is right now.</div>
   <div class="gnota">A LeFou can modulate <b>another LeFou</b> —its rate, its glitch, the amount of one of its routes— but not itself: its own device is left out of the destination list.</div><div class="gnota">Each route also carries its <b>multiplier</b>, the drop-down right after the destination: it reads the same LFO at <b>÷8, ÷4, ÷2, ×1, ×2, ×4 or ×8</b> of its rate, following its phase —a route at ×2 goes round exactly twice for each turn of the LFO, and one at ÷2 starts with it—. The shape, Symmetry, Glitch and Smoothing apply to all of them alike. So a single LeFou can move the filter in quarter notes and the pan in bars. With <b>PER BAR</b>, a divided route also starts again on every bar. The display shows the LFO at ×1, and a multiplied route going past about <b>20 Hz</b> comes out stepped, because of the path’s ceiling. Changing the multiplier while playing makes that route’s phase jump.</div>`,
    notas: {
      forma: 'The eight shapes: SINE, TRIANGLE, SAW ↑, SAW ↓, SQUARE, STAIRS —eight steps—, RANDOM and DRIFT. RANDOM picks a value once per cycle and holds it; DRIFT moves from one value to the next along a smooth curve. Both draw from the seed, so they repeat.',
      sim: 'It bends TIME, not the shape: to one side the rise eats the cycle and the fall is squeezed. It turns a triangle into a saw without changing shape, and tilts the sine.',
      suave: 'Rounds the corners, and it comes AFTER the glitch: that is what lets you have smooth steps instead of choosing between broken and smooth.',
      gli: 'Breaks the wave. A single control that layers freeze, quantise, phase jump and dropout as it rises. It repeats identically on every pass.',
      sync: 'FREE runs at whatever Frequency says; TO TEMPO, at its Division, to the project tempo. With the transport stopped both keep running: TO TEMPO at the project tempo from where the playhead is, snapping back to the grid on play.',
      disp: 'FREE-RUN never restarts. PER BAR starts again on every bar, which is what makes the movement and the pattern line up.',
      rate: 'The hertz when not synced. It reaches 0.01 Hz —one cycle every minute and a half— and 20: above that the modulation path would step audibly.',
      div: 'The cycle in beats when synced, from four bars to 1/32, with their triplets.',
      fase: 'Where the cycle starts. It is what separates two LeFous running at the same speed so they do not move together.',
      r1d: 'The route\'s destination. It offers the same list as automation: every control of every device on the track, their pads, and the mixer\'s volume, pan and sends. There are eight identical routes.',
      r1a: 'How far this route moves its destination, measured in control travel: at 100 %, half the travel each way. It carries the destination\'s own scale, so on a logarithmic control it moves in octaves. It is bipolar: negative goes the other way. There are eight identical routes.',
      r1x: 'The route\'s multiplier: the rate at which it reads the LFO, from ÷8 to ×8, following its phase. There are eight identical routes.'
    } },

  'fx-peakmod': { t: 'PeakMod', busca: 'peakmod peaks dead mans catch modulator envelope adsr dual attack repeating looping randomised bouncing ball lfo tap fm wave shape plo sequencer mini mod turing machine pulse shaper randomizer bytebeats destination gate',
    h: `<p>A modulator in <b>LeFou</b>’s family with the modulators of <b>Peaks</b>, the Mutable Instruments module, in the <b>Dead Man's Catch</b> version of its firmware: the same ones <b>BouncingGrooves</b>, the house’s other application, carries. Nineteen to choose from, their four knobs, a display of what has just happened, a clock and the usual <b>eight routes</b>.</p>
   <p>They are not rewritten: it is the <b>firmware itself, compiled</b>, the same binary that sounds in <b>PeakDrums</b>’ Peaks models. A PeakMod envelope takes as long as it does on the module because it is the module’s.</p>
   <h3>The nineteen</h3>
   <p>In the drop-down, in three groups: envelopes, LFOs and sequencers.</p>
   <h4>Envelopes</h4>
   <ul>
     <li><b>Envelope ADSR</b> — the usual envelope: <b>Attack</b>, <b>Decay</b>, <b>Sustain</b> and <b>Release</b>, from 0.5 ms to 8 s. It stays at the Sustain while the gate is open and releases when it closes.</li>
     <li><b>Dual Attack</b> — the same, but when the gate closes it <b>attacks again</b> to the top before releasing: each gate gives two hits, one on opening and one on closing.</li>
     <li><b>Repeating Attack</b> — repeats <b>attack and decay</b> while the gate is open, and when it closes it releases from wherever it is. With long gates it is a tremolo that starts with each one.</li>
     <li><b>Looping Envelope</b> — an envelope that <b>starts again by itself</b>: <b>Attack</b>, <b>Decay</b>, <b>Level</b> and <b>Release</b>. The gate restarts it.</li>
     <li><b>Randomised AD</b> — attack and decay whose level and decay <b>change at random</b> on every trigger, as much as <b>Rand. level</b> and <b>Rand. decay</b> say.</li>
     <li><b>Bouncing Ball</b> — a <b>ball that falls and bounces</b>: each gate drops it from the <b>Initial height</b> with the <b>Initial velocity</b>; <b>Gravity</b> says how fast it falls and <b>Bounce</b> how much it keeps on each bounce. The bounces get closer until it stops.</li>
   </ul>
   <h4>LFO</h4>
   <ul>
     <li><b>LFO</b> — the module’s LFO, from 1/32 to 160 Hz, with five <b>Shapes</b> —sine, triangle, square, steps and noise— that the <b>Parameter</b> bends: it folds the sine, tilts the triangle into a ramp, narrows the pulse, counts the steps —from 2 to 17— or smooths the noise. It comes on FREE; with the clock on TO TEMPO, each gate sends it back to its <b>Reset phase</b>.</li>
     <li><b>Tap LFO</b> — an LFO with no frequency knob: it takes it from the <b>time between gates</b>, like a tap tempo, so with the clock on TO TEMPO it goes round once per Division. <b>Level</b> is its amplitude, and <b>Shape</b> and <b>Parameter</b> are the LFO’s.</li>
     <li><b>FM LFO · sine</b> and <b>· random</b> — an LFO whose frequency is moved by another, a sine in the first and a random source in the second. <b>Frequency</b>, <b>Shape</b> —seven, from sine to noise—, <b>FM frequency</b> and <b>FM depth</b>, which does nothing at the centre and modulates one way or the other to each side.</li>
     <li><b>Wave-shape LFO · sine</b> and <b>· random</b> — the same, but what moves is the <b>shape</b> of the wave and not its frequency: <b>WS frequency</b> and <b>WS depth</b>, also with zero at the centre.</li>
     <li><b>PLO · phase loop</b> — an oscillator <b>locked to the gate</b>: it follows its period and multiplies or divides it by powers of two (<b>Ratio</b>, from ÷16 to ×8), with its shape moved by a sine. It needs the clock on TO TEMPO.</li>
   </ul>
   <h4>Sequencers</h4>
   <ul>
     <li><b>Mini Sequencer</b> — <b>four steps</b>, one per gate, with the four knobs as values.</li>
     <li><b>Mod Sequencer</b> — <b>eight steps</b> with four knobs: each one carries two steps, 1 and 5, 2 and 6, and so on.</li>
     <li><b>Turing Machine</b> — a <b>shift register</b> like the one in Music Thing’s module: each gate moves it one step, and <b>Probability</b> is the chance of flipping the bit that comes round: at zero the pattern repeats as it is, over most of the travel it changes little by little —up to 12 % of the time— and at the top it always flips. <b>Range</b> scales the output, <b>Length</b> is the register’s length, from 8 to 32 bits, and <b>Divider</b> divides the clock from 1 to 8. In this firmware the register moves <b>two bits per gate</b>, so a fixed pattern repeats in half as many gates as bits: every four with 8.</li>
     <li><b>Pulse Shaper</b> — each gate gives a <b>burst of pulses</b>: <b>Initial delay</b>, the <b>Duration</b> of each pulse, the <b>Delay</b> between them and how many <b>Repeats</b>. They are read with a 10 ms hold, so two pulses less than one 5 ms tick apart —with a short Delay and a long Duration— come out as one.</li>
     <li><b>Pulse Randomizer</b> — lets each gate through with the probability of <b>Acceptance</b> and <b>repeats</b> it, like an echo, with that of <b>Repetition</b>, after a <b>Mean delay</b> that varies as much as <b>Rand. delay</b> says. It comes out as pulses, with the same hold as the Pulse Shaper.</li>
     <li><b>Bytebeats</b> — <b>bytebeat equations</b>, the ones that make music out of a counter and four bit operations: <b>Frequency</b> is the counter’s speed, <b>P0</b> and <b>P1</b> the parameters and <b>P2</b> picks one of eight equations. Each gate restarts the counter.</li>
   </ul>
   <div class="gnota">Choosing another modulator loads <b>its</b> factory knobs and its clock: the four knobs mean something else on each one, and inheriting an envelope’s Level as the PLO’s Ratio would be inheriting nothing. The labels and units —milliseconds, hertz, ×2— change with it.</div>
   <h3>The clock</h3>
   <p>The <b>gate</b> is what fires the envelopes, drops the ball, steps the sequencers and launches the bursts. With the clock on <b>TO TEMPO</b> it opens once per <b>Division</b> —from four bars to 1/32, with triplets—. On almost all of them what counts is when it opens, not how long it stays open: measured, the gate’s length changes nothing. The three envelopes that <b>sustain</b> —Envelope ADSR, Dual Attack and Repeating Attack— also look at when it closes, and only with them does the <b>Gate</b> knob appear: how much of the Division stays open. On <b>FREE</b> there is no gate: the LFOs run at their frequency and whatever needs firing stays still. The LFOs come on FREE —except the Tap LFO and the PLO, which live on the gate— and the rest on TO TEMPO.</p>
   <p>The gate comes from the transport <b>position</b>, worked out sample by sample: it lands in its place even though the modulation path only writes every 5 ms. With the transport <b>stopped</b> there is no gate —what is free keeps running and what is fired waits—, as in BouncingGrooves.</p>
   <h3>How it reaches the other devices</h3>
   <p>Like LeFou: through the <b>automation</b> path, every <b>5 ms</b>, and <b>adding</b> around the knob’s value, with the amount measured in knob travel. That is why the routes, <b>Smoothing</b> and the destination list are LeFou’s.</p>
   <div class="gnota">Peaks’ LFOs reach <b>160 Hz</b> and here they do too, because that is the module’s whole range. But the path writes <b>200 times a second</b>, so above about <b>20 Hz</b> what reaches the destination comes out stepped or folded. The same goes for <b>Bytebeats</b>, which run at audio rate on the module: here they are read every 5 ms and what is left is their rhythmic outline, not their sound.</div>
   <div class="gnota">The <b>random</b> modulators really are random when playing, but the <b>export repeats</b>: before each render the module goes back to how it was born, with its number generator at the same point. Exporting twice gives the same thing twice.</div>
   <div class="gnota">The <b>display</b> draws the last 2.4 seconds of what has come out, with the bottom line as zero for the ones that only rise —envelopes, ball and pulses— and the middle one for the rest.</div><div class="gnota">Each route also carries its <b>multiplier</b>, right after the destination: it reads a copy of the modulator running at <b>÷8 … ×8</b> of its rate, the clock and the module itself together. At ×2 an envelope fires twice as often and lasts half as long, an LFO runs at double rate and a sequencer moves two steps per Division. Every multiplier in use is another copy of the module, with its own state: a random modulator does not come out the same on the ×1 route as on the ×2 one, and a new copy starts from scratch —an envelope at rest until the next gate—. The display shows the ×1 one.</div>`,
    notas: {
      tipo: 'Which of the nineteen Peaks modulators. Changing it loads its factory knobs and its clock.',
      m1: 'The modulator’s first knob. Its label says what it is: the envelope’s Attack, the ball’s Gravity, an LFO’s Frequency, the PLO’s Ratio, a sequencer’s first step…',
      m2: 'The modulator’s second knob: Decay, Bounce, Shape, the second step, the Duration of the pulses…',
      m3: 'The modulator’s third knob: the envelope’s Level, the ball’s Height, the frequency of the LFO that moves the other one, the third step…',
      m4: 'The modulator’s fourth knob: Release, the ball’s Initial velocity, the modulation depth, the fourth step, the Repeats, the Bytebeats equation…',
      reloj: 'TO TEMPO opens the gate once per Division; FREE never opens it and the LFOs run on their own.',
      div: 'How often the gate opens with the clock on TO TEMPO, from four bars to 1/32, with triplets.',
      puerta: 'How much of the Division the gate stays open. It only appears with Envelope ADSR, Dual Attack and Repeating Attack, which sustain while it is open; on the others it changes nothing.',
      suave: 'Rounds off what comes out, after the modulator: it is what turns a sequencer’s steps into ramps.',
      r1d: 'Destination of the route. The same list as LeFou and automation: the knobs of the track’s devices, their pads and the volume, pan and sends. There are eight identical routes.',
      r1a: 'How much this route moves its destination, in knob travel: at 100 %, half the travel each way. The modulators that only rise —envelopes, ball, pulses— push one way. There are eight identical routes.',
      r1x: 'The route\'s multiplier: the rate at which the copy of the modulator it reads runs, clock included, from ÷8 to ×8. There are eight identical routes.'
    } },

  'fx-comp': { t: 'Compress', busca: 'compressor dynamics threshold ratio knee sidechain ducking kick bass trigger model clean fet optical 1176 la-2a input output all peak reduction gain compress limit',
    h: `<p>A compressor with <b>three models</b> and an <b>external sidechain</b>: it can compress one track with what sounds on another. It is what hollows out the bass under every kick, and what makes room for the vocal in the backing.</p>
   <p>The <b>MODEL</b> button, at the top of the <b>COMPRESSION</b> section, chooses between <b>CLEAN</b>, <b>FET</b> and <b>OPTICAL</b>, and the panel shows only the controls of the model in use. All three share <b>Mix</b>, the <b>SIDECHAIN</b> section —the source, the <b>High pass</b> and <b>Audition</b>— and the <b>REDUCTION</b> meter. The model can be changed with the transport running: the incoming one runs silently for 30 ms, to reach the reduction it should have, and the two crossfade in 20 ms, with no click.</p>
   <h3>CLEAN</h3>
   <p>A feed-forward compressor with no colour: it measures the trigger signal and reduces according to <b>Threshold</b>, <b>Ratio</b> and <b>Knee</b>, with whatever <b>Attack</b> and <b>Release</b> it is given. <b>COMPRESSION</b> holds <b>Threshold</b>, <b>Ratio</b>, <b>Knee</b> and <b>Makeup</b>; <b>TIMES</b> holds <b>Attack</b>, <b>Release</b>, <b>Mix</b> and the <b>Detector</b> button, which chooses between peak —fast, for controlling transients— and RMS, closer to how loudness is perceived and more suitable on a bus.</p>
   <h3>FET</h3>
   <p>A feedback compressor in the manner of the 1176: the detector listens to the output, the threshold is fixed and <b>Input</b> drives the signal into it. Turning it up compresses harder and dirtier; <b>Output</b> restores the level. It attacks very fast and releases according to the material: after an isolated hit it recovers in the <b>Release</b> time; after a sustained passage it takes about twice as long, which keeps it from pumping. <b>COMPRESSION</b> holds <b>Input</b>, <b>Output</b> and the <b>RATIO</b> button; <b>TIMES</b> holds <b>Attack</b>, <b>Release</b> and <b>Mix</b>.</p>
   <ul>
     <li><b>Input</b> (−24 to +24 dB). At 0 dB and <b>RATIO 4</b>, a mix at −18 dBFS RMS is compressed by about 3.5 dB on average; every 6 dB more input is about 4.5 dB more reduction.</li>
     <li><b>Output</b> (−24 to +24 dB). It sits before the output stage: set very high, it saturates too.</li>
     <li><b>Attack</b> (20 µs to 0.8 ms): the time to two thirds of the gain reduction at ratio 4. Higher ratios are faster. At the minimum almost no transient gets through; at the maximum the first half millisecond of a hit does.</li>
     <li><b>Release</b> (50 ms to 1.1 s): the recovery after a hit; after sustained material, about twice as long.</li>
     <li><b>RATIO</b> 4 · 8 · 12 · 20 · ALL. Each value raises the threshold: 6 dB from 4 to 20. The knee is soft at 4 and hard at 20. <b>ALL</b> is the hardware's four buttons pressed together: the threshold rises another 4.5 dB, the attack lags, the curve flattens and the distortion soars —a 1 kHz tone comes out with 4 % distortion, ten times more than at 20 with the same input—.</li>
   </ul>
   <p>The FET adds second harmonic as it compresses, around 0.3 % with 10 to 20 dB of reduction. With attack and release at minimum, low notes are reshaped cycle by cycle: ten times more distortion at 50 Hz. It loses 2 dB at 20 Hz and adds 0.4 dB at 10 kHz.</p>
   <h3>OPTICAL</h3>
   <p>A compressor in the manner of the LA-2A. It has no threshold, ratio, attack or release: all of it comes from an optical cell —a light panel and a photoresistor— lit by the output itself. So it compresses with a very soft knee, attacks in about 10 ms —faster the harder the hit— and lets go in two stages: half of the reduction is gone in about 70 ms and the rest takes one to several seconds, longer the longer and harder it has been compressing. After a tenth of a second hit it is back to 90 % in 0.2 s; after four seconds compressing 14 dB, in more than two. The cell remembers: the same passage played again without stopping does not sound exactly the same. <b>COMPRESSION</b> holds <b>Peak Reduction</b>, <b>Gain</b>, <b>Mix</b> and the <b>COMPRESS</b> / <b>LIMIT</b> button; there is no times section.</p>
   <ul>
     <li><b>Peak Reduction</b> (0 to 100): how hard the cell is driven; it moves threshold and amount together. At 30 a tone at −18 dBFS RMS starts to compress; at 45, the factory setting, a mix at that level gets about 3.5 dB on average and 7 on the hits; at 60 the same tone gets 11. At 0 it does not compress at all.</li>
     <li><b>Gain</b> (−12 to +30 dB): the output level, to make up what the reduction takes. It does not change how it compresses.</li>
     <li><b>COMPRESS</b> / <b>LIMIT</b>. In COMPRESS the ratio is around 3:1. LIMIT feeds a little of the input into the sidechain: with light reduction it sounds the same, with heavy reduction the output stays almost flat (16:1 at 20 dB of reduction).</li>
   </ul>
   <p>Highs compress a little more than lows at the same level —about 4 dB more at 10 kHz than at 100 Hz—, and the sidechain <b>High pass</b> is the way to take lows out of what the cell hears: at 300 Hz a bass compresses about 6 dB less and the highs the same. Distortion, mostly third harmonic, rises with reduction and level: 0.8 % with 6 dB at −18 dBFS RMS.</p>
   <h3>The sidechain</h3>
   <p>The drop-down chooses which track triggers the compression, in all three models. With <b>INTERNAL</b> it is triggered by its own signal, which is an ordinary compressor. With a track chosen, what decides how much is reduced is <i>that</i> signal, while what gets compressed is still the one here. On the <b>FET</b>, <b>Input</b> drives the trigger signal too, and a trigger track compresses as much as the track's own signal would at the same level.</p>
   <p>The trigger is taken <b>before the fader</b> of the source track, so raising or lowering the kick's volume does not change the ducking. Muting it does switch it off: with no source there is no trigger, and the compressor stops acting entirely.</p>
   <p>The <b>high pass</b> filters only the trigger signal, not what you hear. Raising it to 200–300 Hz stops any low note of the material itself from triggering the compression; on a kick, taking it all the way down is what gives the most marked pumping.</p>
   <p>The three sidechain controls sit in <b>one column</b>, next to the menu: <b>Gain</b> (±24 dB), the <b>High pass</b> and the <b>Low pass</b> (12 dB per octave; all the way down and all the way up, <b>OFF</b>). Gain and low pass act only on what comes from the chosen track: with a weak trigger signal, raising the gain makes it compress more without touching the threshold; a low pass at 100–150 Hz lets only the thump of the kick trigger, not the cymbals or the noise that come with it. The same column is on every device with a sidechain —the <b>Stripe</b>, <b>Filtr</b>, <b>EQRes</b>, <b>Mars</b>, <b>Align</b> and plugins with a sidechain input—, and there the high pass also acts only on the chosen track. All three can be automated when a track is chosen.</p>
   <p><b>Audition</b>, set to <b>THE TRIGGER</b>, puts what the detector hears on the output: the trigger signal already through the high pass, so you can set it by ear. With a track chosen it is that track's signal; with the sidechain on <b>INTERNAL</b>, this channel's own, summed to mono. While it is on, what comes out is not the compressed track. <b>FET</b> and <b>OPTICAL</b> are feedback compressors: on <b>INTERNAL</b> their detector hears the output of the cell, so what you audition is that trigger already compressed.</p>
   <p>Below, a status line says how the trigger stands: internal, external and active, or a chosen source with no signal —muted, or with nothing playing—.</p>
   <h3>The gain reduction meter</h3>
   <p>The <b>REDUCTION</b> section says how many decibels the compressor is taking off right now, whatever the model. It reads <b>top to bottom</b>: <b>zero is at the top</b> and the reduction <b>hangs</b> from it, as on any console and as the rest of the program's meters do. The scale reaches <b>−24 dB</b> and is labelled every six, and the colour goes with it —acid to red— so you can see at a glance whether it is stroking or crushing without reading the figure below.</p>
   <h3>The rest</h3>
   <p><b>Mix</b> below 1 is parallel compression: density without losing the transients. It works in all three models, and the dry and the compressed add up in phase.</p>
   <p><b>FET</b> and <b>OPTICAL</b> run at <b>×4</b>. In a fast compressor the gain moves inside the signal's own cycle, and that multiplication makes harmonics that, at the sample rate, would fold back into the band. At ×4 they delay the signal by <b>36 samples</b> —0.75 ms at 48 kHz—: their dry Mix path carries the same delay and latency compensation evens the track out with the rest of the mix. CLEAN delays nothing.</p>
   <div class="gnota">Measured at 48 kHz with a 5 kHz sine: the FET on ALL, with attack and release at their minimum, leaves what folds below 20 kHz at <b>−70 dB</b>, and the OPTICAL with little reduction and the sine at 0 dBFS peak, at <b>−100 dB</b> (at 44.1 kHz, −72 and −91). The price is the arithmetic: FET or OPTICAL cost about <b>5 %</b> of a core per instance, some five times as much as without oversampling.</div>
   <div class="gnota">The detector hears the <b>sum of both channels</b> —the ones here or the trigger track's—, not each one separately, in all three models: compressing the channels apart would shift the stereo image.</div>`,
    notas: {
      model: 'Chooses the compressor: CLEAN, feed-forward and colourless; FET, a feedback design in the manner of the 1176; OPTICAL, in the manner of the LA-2A. The panel shows only the controls of the model in use, and changing it while playing does not click.',
      mix: 'Proportion between the compressed signal and the dry one, in all three models. Below 1 it is parallel compression.',
      scHp: 'High pass on the trigger signal, not on what you hear, in all three models. Stops the low end from triggering the compression.',
      lis: 'Puts what the detector hears on the output: the trigger signal already filtered —the chosen track\'s or, on INTERNAL, this channel\'s own summed to mono—, to set the high pass by ear. On FET and OPTICAL, with INTERNAL, it is the output of the cell: the trigger already compressed.',
      th: 'Threshold: above this level it starts compressing.',
      ratio: 'Reduction ratio above the threshold.',
      atk: 'Attack time. Short controls the peaks; long keeps the punch.',
      rel: 'Release time.',
      knee: 'Softens the way compression comes in around the threshold. 0 is a hard knee.',
      mk: 'Make-up gain at the output.',
      det: 'PEAK responds to transients; RMS measures energy and is closer to how loudness is perceived.',
      fIn: 'Drives the signal into the FET\'s fixed threshold: more input, more compression and more distortion. It drives the trigger signal too.',
      fOut: 'Output level. It sits before the output stage: set very high, it saturates too.',
      fAtk: 'The time to two thirds of the gain reduction at ratio 4. Higher ratios are faster.',
      fRel: 'The recovery after an isolated hit. After a sustained passage it takes about twice as long.',
      fRat: 'The hardware\'s four ratio buttons; each one raises the threshold and hardens the knee. ALL is the four pressed together: a higher threshold, a lagging attack and much more distortion.',
      oRed: 'How hard the cell is driven: it moves threshold and amount of reduction together. At 0 it does not compress.',
      oGan: 'Output level, to make up what the reduction takes. It does not change how it compresses.',
      oLim: 'COMPRESS is around 3:1. LIMIT feeds some of the input into the sidechain: with light reduction it sounds the same, with heavy reduction the output stays almost flat.'
    } },

  'fx-maxim': { t: 'Maxim', busca: 'maxim maximizer limiter loudness volume master mastering ceiling true peak lufs learn transients soft clip upward compression',
    h: `<p>A <b>maximizer</b>: it raises the loudness of a mix as far as you like without any peak going over the ceiling. It goes at the end of the master chain.</p>
   <h3>How it works</h3>
   <p>Lowering the <b>Threshold</b> raises the signal by the same number of decibels and pushes it against the <b>Ceiling</b>. Whatever would go over it, the limiter brings down before it arrives: it looks a few milliseconds ahead and splits the reduction in two parts. The <b>transient</b> part comes in whole on the hit and leaves at once; the <b>sustained</b> part rises and falls slowly with the loud passages. A lone hit only takes the first and does not make the rest pump; a whole chorus ends up in the second and does not make the bass wobble.</p>
   <div class="gnota">The latency is set by the <b>Mode</b>: at 48 kHz, 2.4 ms in LL, 5.9 in I and II and 7.5 in MULTI. It is compensated across the whole mix, and when the mode changes while playing the compensation slides without cutting. See <b>What an audio effect is</b>.</div>
   <h3>MAXIMIZE</h3>
   <p>The display shows the reduction of the last four seconds hanging from the top edge, with lines every 3 dB, and three figures at the foot: the current <b>reduction</b>, the output <b>peak</b> and the <b>short-term</b> loudness, in LUFS.</p>
   <ul>
     <li><b>Mode</b> — the limiter. <b>LL</b>, low latency, looks 1.5 ms ahead: the lightest, for when the delay matters. <b>I</b> looks 5 ms ahead and lengthens the release when the low end dominates, since bass released fast distorts inside its own waveform. <b>II</b> is like I, but starts coming down closer to the hit and leaves more punch. <b>MULTI</b> splits the signal into four bands —below 120 Hz, up to 1 kHz, up to 6 kHz and above— and when it has to come down, it first lowers the band contributing most to the peak: a kick drum does not take the vocal with it. Behind them, a stage like LL guarantees the ceiling. It is the most expensive: about three times what I costs.</li>
     <li><b>Style</b> — how it releases. <b>PUMPING</b> releases everything slowly, without the sustained part: you can hear it breathe, and in some styles that is the point. <b>BALANCED</b> is the split described above. <b>CRISP</b> releases faster: more loudness and more definition, at the cost of some distortion in the low end. <b>CLIPPING</b> releases almost instantly and behaves almost like a clipper.</li>
     <li><b>Threshold</b> — how hard it pushes, from 0 to −30 dB: it is how much the signal is raised before the limiter.</li>
     <li><b>Character</b> — all the times at once, from a quarter to four times those of the style: down, faster and more aggressive; up, slower and gentler.</li>
   </ul>
   <h3>OUTPUT</h3>
   <ul>
     <li><b>Ceiling</b> — the level nothing goes over, from 0 to −12 dB. Besides the limiter, the output is clipped there: it is a contract, not a tendency.</li>
     <li><b>Detector</b> — with <b>SAMPLE</b> it looks at the samples; with <b>TRUE PEAK</b> it also looks between them, oversampling ×4 as BS.1770 prescribes, which is how meters and platforms measure true peak. With TRUE PEAK the ceiling also holds for that peak, and it is what the platforms ask for on delivery.</li>
     <li><b>Learn</b> — while playing, it measures the short-term loudness of the output and moves the <b>Threshold</b> until it sits at the <b>Target</b>. It switches itself off once it has been there for two seconds, and the threshold stays where it left it; undo takes it back to where it was. Stopped or in silence it moves nothing. It is best done over the loudest part of the song: learnt on a verse, the chorus ends up above.</li>
     <li><b>Target</b> — the loudness Learn looks for, from −24 to −5 LUFS. −14 is the streaming platforms' reference.</li>
   </ul>
   <h3>TRANSIENTS</h3>
   <ul>
     <li><b>Emphasis</b> — raises the hits before the limiter, up to 9 dB, comparing a fast envelope with a slow one: a maximizer eats the punch and this gives it back. At zero it touches nothing.</li>
     <li><b>Transient independence</b> and <b>sustain independence</b> — how much each channel is limited on its own. At zero both channels come down together and the stereo image does not move; turned up, a hit on one side does not duck the other. Separately you gain loudness at the cost of the image, which is why there are two controls: the usual thing is to free the transients —they are too short for the swing to be noticed— and keep the sustain linked, which would move the image.</li>
   </ul>
   <h3>COLOR</h3>
   <ul>
     <li><b>Soft clip</b> — a curve that rounds the peaks before the limiter, from half the ceiling up and oversampled ×4. It takes work off the limiter and adds density and some harmonics: more grain and less pumping. At zero the signal does not go through it.</li>
     <li><b>Upward</b> — upward compression: it raises what is quiet —whatever sits more than 12 dB below the ceiling—, up to 12 dB and with a 2:1 slope at 100 %. It fills in the valleys without touching the peaks. Below −60 dBFS it raises nothing, so as not to lift the noise in the tails.</li>
   </ul>
   <div class="gnota"><b>MULTI shifts the phase</b> around the crossovers even when it is not limiting: the four bands sum flat in level but not in phase, as in any multiband. You will not hear it; a null test will. LL, I and II, when not limiting, leave the signal untouched.</div>`,
    notas: {
      thr: 'How hard the signal is pushed against the ceiling: lowering the threshold raises the signal before the limiter by the same amount.',
      car: 'All the times at once, from ×¼ to ×4: down, faster and aggressive; up, slower and gentle.',
      modo: 'LL, low latency · I, a release that looks after the low end · II, more punch · MULTI, four bands that first lower the one contributing most to the peak.',
      est: 'PUMPING, everything releases slowly · BALANCED, fast transients and slow sustain · CRISP, releases faster · CLIPPING, almost a clipper.',
      ceil: 'The level nothing goes over. The output is clipped there besides being limited.',
      tp: 'SAMPLE looks at the samples; TRUE PEAK also at the peaks between them, ×4 as in BS.1770.',
      apr: 'Moves the Threshold, while playing, until the short-term loudness reaches the Target, and switches itself off.',
      obj: 'The loudness Learn looks for. −14 LUFS is the streaming reference.',
      enf: 'Raises the hits before the limiter, up to 9 dB, to give back the punch.',
      indT: 'How much each channel limits the transient part on its own. At zero, linked.',
      indS: 'How much each channel limits the sustained part on its own. At zero, linked: the image does not move.',
      clip: 'Rounds the peaks before the limiter, at ×4: more density and less work for the limiter.',
      up: 'Raises what is quiet, up to 12 dB, without touching the peaks. Nothing below −60 dBFS.'
    } },
  'fx-limiter': { t: 'Limitor', busca: 'limiter ceiling brickwall lookahead master',
    h: `<p>A brickwall limiter with look-ahead. Its job is that <b>nothing</b> goes past the ceiling, not to compress tastefully: it goes at the end of the master.</p>
   <h3>How it works</h3>
   <p>It delays the signal by the <b>look-ahead</b> and, looking at that future, lowers the gain before the peak arrives. The gain is computed with a sliding minimum over a monotonic queue, so the attack is genuinely instantaneous when it needs to be and gentle when it does not.</p>
   <p>The peak is measured <b>linked</b> across both channels: limiting each on its own would shift the stereo image. And <b>Release</b> works in two stages: a fast one, 10 ms, for isolated peaks, and the knob's for sustained passages. Whichever reduces less wins, so a single hit does not leave the master ducked for half a second.</p>
   <h3>The panel</h3>
   <p><b>OUTPUT</b> carries <b>Ceiling</b> and <b>Input gain</b>; <b>TIMES</b>, <b>Look-ahead</b> and <b>Release</b>; and <b>REDUCTION</b> is a meter of how many decibels are being taken off, from 0 to 12, with the figure below.</p>
   <div class="gnota">That delay is compensated across the whole mix: a track with a Limitor sounds together with the others, whether it is on or off. See <b>What an audio effect is</b>.</div>`,
    notas: {
      ceil: 'Absolute output ceiling. Nothing goes past it.',
      gain: 'Input gain: this is the control you push the material against the ceiling with.',
      la: 'Look-ahead. More milliseconds let it stop longer peaks without distorting, at the cost of more delay.',
      rel: 'How long it takes to give the gain back. Short sounds louder and tighter; long, more natural.'
    } },

  'fx-otter': { t: 'OTTer', busca: 'otter ott multiband compressor upward downward compression three bands lows mids highs high low threshold density squash',
    h: `<p>A <b>three-band compressor that compresses downwards and upwards at the same time</b>: whatever goes over the high threshold is brought down and whatever stays under the low threshold is brought up. The result is dense, bright and very upfront. Its default setting is loud on purpose; <b>Depth</b> and <b>Mix</b> take it wherever it is needed.</p>
   <h3>How it works</h3>
   <p>Two fourth-order crossovers split the signal into <b>LOWS</b>, <b>MIDS</b> and <b>HIGHS</b>, which sum back flat. Each band has two thresholds: above the <b>high</b> one it compresses downwards, at a near-limiting ratio; below the <b>low</b> one it compresses upwards, by up to +30 dB; in between nothing is touched. Then comes the band <b>Gain</b>. Each band has its own times, faster the higher it is.</p>
   <div class="gnota">It has no latency: everything is filters with no lookahead. In silence the native engine puts it to sleep and it costs nothing.</div>
   <h3>COMPRESSION</h3>
   <ul>
     <li><b>Depth</b> — how much it compresses, in both directions at once. At zero the bands only carry their gain.</li>
     <li><b>Mix</b> — compressed against original signal, inside each band.</li>
     <li><b>Up</b> and <b>Down</b> — each direction on its own, from 0 to 200 %. With UP at zero nothing is raised; with DOWN at zero nothing is lowered.</li>
     <li><b>Attack</b> and <b>Release</b> — the times of the three bands at once, from ×0.02 to ×55 of their own.</li>
   </ul>
   <h3>BANDS</h3>
   <p><b>Crossover 1</b> and <b>Crossover 2</b> separate the bands. Below them, the display: one column per band with its level —going in, in grey; coming out, in colour— and its two thresholds; the shaded part in between is what is left alone. Both lines can be dragged vertically, just like turning the knobs.</p>
   <h3>LOWS, MIDS and HIGHS</h3>
   <ul>
     <li><b>High threshold</b> — above it, the band goes down.</li>
     <li><b>Low threshold</b> — below it, the band goes up. Setting it very low leaves the noise floor alone.</li>
     <li><b>Gain</b> — the band level after compression, from −30 to +30 dB.</li>
   </ul>
   <h3>OUTPUT</h3>
   <ul>
     <li><b>Input</b> — what goes into the compressors: raising it pushes them harder, like lowering every threshold.</li>
     <li><b>Output</b> — the final level.</li>
   </ul>
   <div class="gnota"><b>Mind the volume</b>: by default it raises quiet parts a lot and the bands carry plenty of gain. To compare, match the level with <b>Output</b>; otherwise whatever is louder always seems better.</div>`,
    notas: {
      prof: 'How much it compresses, upwards and downwards at once. At zero, only the band gains.',
      mix: 'Compressed against original signal, inside each band.',
      arr: 'How much whatever is under the low threshold is raised. At zero nothing is raised.',
      aba: 'How much whatever goes over the high threshold is lowered. At zero nothing is lowered.',
      atk: 'The attacks of the three bands, from ×0.02 to ×55.',
      rel: 'The releases of the three bands, from ×0.02 to ×55.',
      c1: 'Where the lows end and the mids begin.',
      c2: 'Where the mids end and the highs begin.',
      ua1: 'Above it, the lows go down.', ub1: 'Below it, the lows go up.', g1: 'The level of the lows after compression.',
      ua2: 'Above it, the mids go down.', ub2: 'Below it, the mids go up.', g2: 'The level of the mids after compression.',
      ua3: 'Above it, the highs go down.', ub3: 'Below it, the highs go up.', g3: 'The level of the highs after compression.',
      ent: 'What goes into the compressors: more input, more compression.',
      out: 'The final level, to match volume when comparing.'
    } },
  'fx-deess': { t: 'Deess', busca: 'deess de-esser deesser sibilance esses vocal voice s highs key sidechain split wideband',
    h: `<p>A <b>de-esser</b>: it tames the esses and whistles of a voice without dulling it. It listens to a <b>key</b> filtered towards the highs and, when that goes over the threshold, it lowers the whole signal (<b>WIDE</b>) or only what lies above the <b>Split</b> (<b>SPLIT</b>).</p>
   <h3>How it works</h3>
   <p>The key is the input through a high-pass a little below the <b>Split</b> plus a boost at the <b>Peak</b>, so the detector mostly hears the region of the esses. Its level, measured as RMS or peak, feeds a soft-knee compressor; the reduction is applied to the audio, not to the key. In SPLIT the signal is divided into two bands that sum flat: with no reduction, it comes out as it went in.</p>
   <div class="gnota">It has no latency. In silence the native engine puts it to sleep.</div>
   <h3>DETECTOR</h3>
   <p>The display shows the last four seconds of reduction hanging from the top edge, with lines every 6 dB; underneath, the current <b>reduction</b> and the <b>key</b> peak, in colour when it is over the threshold.</p>
   <ul>
     <li><b>Detector</b> — <b>RMS</b> follows the energy and is gentler; <b>PEAK</b> reacts to every ess, however short.</li>
     <li><b>Mode</b> — <b>WIDE</b> lowers the whole signal: more natural on soft voices. <b>SPLIT</b> only lowers what lies above the Split: the body of the voice does not move.</li>
     <li><b>Threshold</b> — from which key level it starts to reduce.</li>
     <li><b>Ratio</b> — how much it reduces above the threshold, from 1:1 to 20:1.</li>
     <li><b>Laxity</b> — the speed: the attack is a quarter of its value in milliseconds and the release a little slower. Low laxity cuts esses instantly; high laxity is softer and more natural.</li>
     <li><b>Gain</b> — raises the output, to make up for what was taken away.</li>
   </ul>
   <h3>KEY</h3>
   <ul>
     <li><b>Split</b> — in SPLIT, where the reduction starts. It also places the key high-pass, a little below.</li>
     <li><b>Level</b> (of the split) — raises or lowers everything going through the key high-pass.</li>
     <li><b>Peak</b>, <b>Level</b> and <b>Q</b> — a boost in the key to aim at that voice's ess: find the frequency with LISTEN on.</li>
     <li><b>Listen</b> — with <b>THE KEY</b> you hear what the detector hears, to tune Split and Peak.</li>
   </ul>`,
    notas: {
      det: 'RMS follows the energy, gentler · PEAK reacts to every ess, however short.',
      modo: 'WIDE lowers the whole signal · SPLIT only what lies above the Split.',
      thr: 'From which key level it starts to reduce.',
      ratio: 'How much it reduces above the threshold.',
      lax: 'The speed: low laxity cuts esses instantly; high laxity is softer.',
      mk: 'Raises the output to make up for what was taken away.',
      f1: 'In SPLIT, where the reduction starts; it also places the key high-pass.',
      g1: 'The level of the key high-pass.',
      f2: 'The frequency boosted in the key: that of the voice\'s esses.',
      g2: 'How much the Peak is boosted in the key.',
      q2: 'How narrow the key boost is.',
      lis: 'THE KEY: you hear what the detector hears.'
    } },
  'fx-transit': { t: 'Transit', busca: 'transit transient shaper transients attack sustain punch hit tail drums percussion band multiband',
    h: `<p>A <b>transient shaper</b>: it raises or lowers the <b>hit</b> of each note and, separately, its <b>tail</b>. There is no trigger threshold: it works the same on a loud note as on a soft one. It works on a <b>band</b>: whatever is outside passes untouched.</p>
   <h3>How it works</h3>
   <p>It follows the band envelope with three curves: a fast one, one that rises slowly —the difference is the hit— and another that stays up and falls at its own pace when the note ends —its difference is the tail—. From that comes a gain that raises or lowers each part on its own.</p>
   <div class="gnota">Its latency is the <b>Lookahead</b>: at zero there is none. It is compensated across the whole mix, and moving it while playing slides the compensation without a dropout. In silence the native engine puts it to sleep.</div>
   <h3>TRANSIENTS</h3>
   <p>The display shows the last four seconds around the 0 dB line: upwards, in colour, what it boosts; downwards, what it takes away, up to ±24 dB. Underneath, the current highest and lowest.</p>
   <ul>
     <li><b>Attack</b> — the hit, from −100 to +100 %. Up, more punch; down, softer. At +100 % a dry hit rises by more than 20 dB: mind the level.</li>
     <li><b>Time</b> (attack) — how long what counts as the hit lasts, from 1 to 500 ms.</li>
     <li><b>Sustain</b> — the tail, from −100 to +100 %. Up, more room and body; down, drier.</li>
     <li><b>Time</b> (sustain) — how long the tail curve takes to fall once the note ends, from 1 ms to 5 s.</li>
     <li><b>Threshold</b> (sustain) — how far the note must drop from its peak to count as ended and let the tail start to fall.</li>
   </ul>
   <h3>BAND</h3>
   <ul>
     <li><b>From</b> and <b>To</b> — the band that is shaped. 20 Hz to 20 kHz is the whole signal; with, say, 2 to 10 kHz you change the click of a kick without touching its low end.</li>
     <li><b>Listen</b> — with <b>THE BAND</b> you hear only the band, already processed.</li>
   </ul>
   <h3>OUTPUT</h3>
   <ul>
     <li><b>Lookahead</b> — delays the audio by up to 5 ms so the gain arrives before the hit. Without it, the first millisecond of a hit passes untouched.</li>
     <li><b>Mix</b> — processed against original, inside the band.</li>
     <li><b>Output</b> — the final level.</li>
   </ul>`,
    notas: {
      atq: 'The hit: up, more punch; down, softer.',
      tatq: 'How long what counts as the hit lasts.',
      sos: 'The tail: up, more body and room; down, drier.',
      tsos: 'How long the tail curve takes to fall once the note ends.',
      usos: 'How far the note must drop from its peak for the tail to start falling.',
      desde: 'Where the shaped band begins.',
      hasta: 'Where the shaped band ends.',
      lis: 'THE BAND: you hear only the band, already processed.',
      ant: 'Delays the audio so the gain arrives before the hit. It is latency, and it is compensated.',
      mix: 'Processed against original, inside the band.',
      out: 'The final level.'
    } },
  'fx-sat': { t: 'Saturn', busca: 'saturation distortion tape fold harmonics',
    h: `<p>Four saturation curves, from the gentlest to folding. With ×4 oversampling, so the harmonics it generates do not fold back into the band.</p>
   <p>Four controls: the <b>Curve</b> —<b>SOFT</b>, <b>TAPE</b>, <b>HARD</b> or <b>FOLD</b>—, <b>Drive</b>, which pushes the signal against it, <b>Output</b> and the <b>Mix</b> with the dry signal.</p>
   <div class="gnota">The oversampling is done by the browser and delays the signal —4 ms in Chrome—. The dry path of the <b>Mix</b> carries the same delay, so parallel saturation does not comb-filter, and the mix compensates for it.</div>`,
    notas: {
      kind: 'SOFT is a gentle peak compression · TAPE imitates the tape curve · HARD clips · FOLD folds the wave onto itself and is the most extreme.',
      drive: 'How hard the signal is pushed against the curve.',
      out: 'Output gain, to compensate for what the drive raises.',
      mix: 'Mix with the dry signal. Lowering it is parallel saturation: density without losing the transients.'
    } },

  'fx-delay': { t: 'Dalai', busca: 'delay echo ping pong sync feedback',
    h: `<p>An echo with feedback, a filter in the loop and a ping pong mode. <b>Feedback</b> says how many repeats there are —it stops at 0.95, so it never runs away—, <b>Brightness</b> is the loop's low pass —each repeat loses top end, as on tape— and <b>Mix</b> balances the dry signal against the echo.</p>
   <h3>Synced or free</h3>
   <p>With <b>Sync</b> <b>ON</b> —the button lights amber— the time is the bar <b>Division</b>, from 1/2 to 1/16, with the dotted 1/8 and 1/16 and the 1/8 triplet, and it follows the project's tempo. On <b>OFF</b>, <b>Free time</b> rules, from 5 ms to 2 s.</p>
   <h3>Ping pong</h3>
   <p>The repeats alternate sides: the input is summed to mono, the first echo goes out on the left, the second on the right, and the feedback crosses. It opens the stereo wide with a mono source. <b>Amplitude</b> says how wide the bounces spread: at 0 the ping pong sounds centred. Outside ping pong it does nothing.</p>`,
    notas: {
      sync: 'Synced to the project tempo (on) or in milliseconds (off).',
      div: 'Division of the bar when synced.',
      ms: 'Delay time in milliseconds when NOT synced.',
      pp: 'Ping pong: the repeats alternate channel and the feedback crosses.',
      amp: 'How wide the ping pong bounces spread. At 0 they sound centred; outside ping pong it does nothing.',
      fb: 'Feedback: how many repeats. Near the maximum it approaches oscillation.',
      tone: 'The repeats’ brightness: a low pass inside the loop, so each repeat loses top end, like tape. It is not a pitch.',
      mix: 'Proportion between the dry signal and the echo.',
      out: 'Level at the device’s output, from −24 to +12 dB. At 0 dB it changes nothing.'
    } },

  'fx-resonix': { t: 'Resonix', busca: 'resonator bank tuned comb karplus strong string tube intervals chord decay damping',
   h:`<p>A <b>bank of six tuned combs</b>. Each band is a feedback delay line set to a <b>note</b>: whatever goes in excites it, and what comes out is that same signal playing the chord. A kick drum into a Resonix tuned to A minor gives you A minor.</p>
   <p>The panel has three sections: <b>TUNING</b> —the <b>STRING</b>/<b>TUBE</b> button, the <b>FREE</b>/<b>SCALE</b> one and the <b>NOTE</b>, <b>FINE</b> and <b>WIDTH</b> knobs—, <b>BANDS</b> —each band's interval, <b>I</b> to <b>VI</b>, with its level beside it— and <b>BODY</b>: <b>DECAY TIME</b>, <b>DAMPING</b>, <b>MIX</b> and <b>LEVEL</b>.</p>
   <h3>Tuned by interval, not by frequency</h3>
   <p>Band <b>I</b> sits on the <b>NOTE</b> —by name, not by a figure in hertz— and the other five follow it by <b>interval</b>: 0 at unison, 7 a fifth, 12 an octave. Moving the note <b>transposes the whole chord</b> and all six keep their relationship.</p>
   <p>That is the difference between a bank that gets used and one that does not: tuning six loose frequencies to a chord means reaching for a calculator every time the key changes.</p>
   <h3>SCALE: tying it to the project key</h3>
   <p>With the switch on <b>SCALE</b>, Resonix stops being tuned by hand: the <b>NOTE</b> moves to the <b>project tonic</b> —the one in the top bar, next to the tempo— keeping whichever octave you had, and every <b>interval</b> falls on the nearest degree. In D natural minor, an interval of 28 semitones —a major third two octaves up— becomes 27, the minor third it should be.</p>
   <p>From then on the scale <b>rules while the switch is on</b>: moving an interval always leaves it on a degree, and the NOTE only moves octave by octave, because the tonic is the tonic.</p>
   <p>And it <b>follows the key</b>: changing it in the bar re-tunes every Resonix in the project that has this switched on, with nothing else to do.</p>
   <div class="gnota"><b>It moves the controls themselves</b> rather than correcting behind your back. The panel always shows what is sounding and the project saves what is sounding, which is the house rule for any pitch control. The trade-off has to be said: <b>switching it off does not bring the chromatic intervals back</b> —that is what Undo is for— and chaining key changes adjusts <b>from where it stood</b>, not from what you first dialled in, so going to another key and back may leave an interval somewhere else.</div>
   <div class="gnota">The rounding is <b>the same one</b> TuringStep and the pitch effect use: one single way of snapping to a scale in the whole file. Two would have drifted apart by the third edit.</div>
   <h3>Decay is a TIME</h3>
   <p>It is the decision you feel most while playing it. A comb with <b>fixed feedback</b> dies away sooner on high notes —the signal goes round more times a second, so it gets multiplied more often— and the whole bank sounds lopsided: the bottom drones and the top is inaudible. Here the feedback is <b>worked out</b> so that T60 is the same on all six.</p>
   <div class="gnota">Measured with an impulse and decay set to <b>1.00 s</b>: the band on <b>A1</b> (55 Hz) takes <b>1.01 s</b> to fall 60 dB, and the one on <b>A5</b> (880 Hz), <b>1.00 s</b>. That is the device doing what the control says, not an approximation.</div>
   <h3>STRING and TUBE are the same line with the sign flipped</h3>
   <ul>
     <li><b>STRING</b> — positive feedback: the comb resonates on <b>every</b> harmonic of its frequency. This is a string held at both ends.</li>
     <li><b>TUBE</b> — negative feedback: the <b>even</b> harmonics cancel and the odd ones remain. This is a tube stopped at one end, in other words a clarinet: hollower and woodier.</li>
   </ul>
   <p>With the same loop, a negative sign would sound an octave lower, so in TUBE the loop is <b>half as long</b> and the note stays where the panel says. Checked at 110 Hz and 440 Hz in both modes, exact.</p>
   <h3>DAMPING is what separates a string from a tin can</h3>
   <p>A one-pole lowpass <b>inside the loop</b>, so it applies once per round trip. The top goes before the fundamental, which is exactly what a real string does. Without it, a comb is metal.</p>
   <div class="gnota"><b>That lowpass also delays, and there lies the classic Karplus-Strong trap.</b> A pole of coefficient <i>a</i> delays <i>a/(1−a)</i> samples: at full damping that is three, and three extra samples in the 109-sample loop of a 440 Hz A is half a semitone of error. They are <b>subtracted from the loop length</b> before it is split up, and that is why the coefficient is capped. Measured: at <b>100 %</b> damping the peak sits at <b>440.2 Hz</b> — nine tenths of a cent.</div>
   <div class="gnota">The fractional delay is done with a <b>first-order allpass</b> rather than linear interpolation. Linear covers the missing fraction of a sample but it is also a treble filter whose cutoff moves with that fraction: the comb loses brightness on some notes and not on others. An allpass delays without touching the magnitude.</div>
   <div class="gnota">Taking a band's level to the bottom of its travel switches it <b>off</b> —the control reads OFF— and it stops costing anything. Turning it back up starts it clean, without whatever was sounding when it went off.</div>
   <div class="gnota"><b>WIDTH</b> detunes the two channels in opposite directions, by up to an eighth of a tone. What widens it is the <b>beating</b> between them, not a delay: a delay between channels is a Haas effect, and a Haas collapses in mono.</div>`,
    notas: {
     scl: 'Ties the tuning to the project key: the note goes to the tonic and the intervals to their degrees. It moves the controls, so the panel shows what is sounding.',
     modo: 'STRING resonates on every harmonic of the note; TUBE only on the odd ones, which is the sound of a clarinet. It is the same line with the sign flipped. Neither lets DC through: on STRING a high pass inside the loop removes it, compensated so the note does not move.',
     nota: 'The note band I is tuned to. The others follow it by interval, so moving it transposes the whole chord.',
     fino: 'Fine tuning in cents, to line up with something that is not in equal temperament.',
     ancho: 'Detunes the two channels in opposite directions. The beating is what widens it; it is not a delay between channels, so it does not collapse in mono.',
     dec: 'How long a band takes to fade by 60 dB. It is a TIME: all six take the same, wherever they are tuned.',
     amort: 'A one-pole lowpass inside the loop: it applies once per round trip, so the top goes before the fundamental. Without it a comb sounds like a tin can.',
     mix: 'How much of the resonated signal comes out. At zero the signal passes untouched, bit for bit.',
     out: 'Level of the resonated signal, before it is mixed with the dry.',
     i1: 'Interval of band I against the NOTE, in semitones. 0 is unison, 7 a fifth, 12 an octave.',
     g1: 'How loud band I is. At the bottom of its travel the band switches OFF and stops costing anything.',
     i2: 'Interval of band II against the NOTE, in semitones. 0 is unison, 7 a fifth, 12 an octave.',
     g2: 'How loud band II is. At the bottom of its travel the band switches OFF and stops costing anything.',
     i3: 'Interval of band III against the NOTE, in semitones. 0 is unison, 7 a fifth, 12 an octave.',
     g3: 'How loud band III is. At the bottom of its travel the band switches OFF and stops costing anything.',
     i4: 'Interval of band IV against the NOTE, in semitones. 0 is unison, 7 a fifth, 12 an octave.',
     g4: 'How loud band IV is. At the bottom of its travel the band switches OFF and stops costing anything.',
     i5: 'Interval of band V against the NOTE, in semitones. 0 is unison, 7 a fifth, 12 an octave.',
     g5: 'How loud band V is. At the bottom of its travel the band switches OFF and stops costing anything.',
     i6: 'Interval of band VI against the NOTE, in semitones. 0 is unison, 7 a fifth, 12 an octave.',
     g6: 'How loud band VI is. At the bottom of its travel the band switches OFF and stops costing anything.'
    } },

  'fx-riiiverb': { t: 'Revival', busca: 'revival riiiverb algorithmic reverb dattorro gardner plate hall room fdn hadamard tail',
    h: `<p>An <b>algorithmic</b> reverb: the tail is neither recorded nor pre-generated, it is produced as it goes, circulating through feedback delay lines. It is the sister of <b>Revolution</b>, which is convolution, and the difference is not one of quality but of nature — it is spelled out below.</p>
   <h3>The six algorithms</h3>
   <p>Changing algorithm <b>changes the machine</b>, not just the shape of the tail: each is a different topology, with its own delay lines and its own controls. That is why the panel is redrawn when you press the switch, and shows what that algorithm has: all six carry Size, Decay, Damping, Diffusion, Pre-delay and Mix; <b>PLATE</b> and <b>HALL</b> add Bandwidth and Modulation, the three <b>ROOM</b>s add Reflections and <b>FDN 8</b> adds Modulation.</p>
   <ul>
     <li><b>PLATE</b> and <b>HALL</b> — the "tank" of <b>Jon Dattorro</b> (<i>Effect Design Part 1</i>, JAES 1997), the design "in the style of Griesinger", which is the Lexicon 224 lineage. Four diffusers at the input and a <b>figure-of-eight</b> loop: two halves that feed each other, each with a modulated allpass, a long delay, a damping filter, a second allpass and another delay. The output is <b>seven crossed taps</b> — the left reads mostly the right half and vice versa — and that is what turns a mono input into stereo with no widener behind it. The paper publishes the <b>plate</b>; HALL is the same tank at hall proportions: the long delays stretched and the diffusers not, because what separates a hall from a plate is that its echoes are further apart, not that its grain is coarser.</li>
     <li><b>ROOM S</b>, <b>ROOM M</b> and <b>ROOM L</b> — the three reverberators of <b>William Gardner</b> (<i>The Virtual Acoustic Room</i>, MIT 1992). Not a tank but <b>nested allpasses</b>: an allpass whose delay contains another allpass, inside a single loop with its filter. The nesting is what fills the room with echoes quickly without the ringing of a series chain, because the outer recursion passes through the inner one on every lap. <b>The three are not the same room at different sizes</b>: they are three different topologies, with more sections the larger the room. Measured with an impulse, the small one gives 8,280 zero crossings per second at 300 ms and the large one 1,050 — a large room takes time to fill, and that is what makes it sound large.</li>
     <li><b>FDN 8</b> — an eight-line feedback delay network with a <b>Hadamard</b> matrix, the Stautner-Puckette and Jot approach. Eight delays that are <b>mutually prime</b> — with a common divisor their echoes would coincide and you would hear eight knocks instead of a tail — each with its own damping, and an orthogonal matrix that mixes every line with every other on each lap. The matrix is applied with <b>butterflies</b>, three stages of adds and subtracts, instead of sixty-four multiplications. It has the same four diffusers in front —a bare FDN has a dense tail but an <b>attack</b> made of eight knocks— and its eight lines are <b>modulated</b>, because with the delays held still the network settles into its own resonances and sounds metallic.</li>
   </ul>
   <div class="gnota"><b>Decay is in seconds</b>, and it means the same in all six. A Dattorro lap lasts half a second and an FDN line forty milliseconds, so the same feedback would give very different decays; that is why each algorithm derives its gain from its own lap time. Measured, with the knob at 2.5 s the six decay in 2.50 · 2.50 · 2.50 · 2.49 · 2.58 · 2.49.</div>
   <div class="gnota"><b>And they all come out at the same level</b> — measured, within 1.6 dB. Each topology has its own taps and no reason to agree, so each algorithm carries its own calibration: changing algorithm is not a change of volume.</div>
   <div class="gnota"><b>Damping is equalised, but only so far, and that is physics.</b> A filter applied once per lap darkens the more the shorter the lap: uncorrected, the same knob would leave the plate at a centroid of 1,267 Hz and the FDN at 633, an octave of difference decided by the topology and not by the knob. But equalising it <b>completely</b> is also wrong: in a real room absorption happens at each reflection, and a hall bounces fewer times per second than a room — which is why its tail stays clear longer, and that is exactly what makes it sound like a hall. So the correction is bounded: it fixes the absurdity and leaves the difference.</div>
   <h3>Revival or Revolution</h3>
   <p><b>Revolution</b> convolves an already-generated tail. That makes it cheap — a convolution costs the same whatever it convolves — and gives it very long tails at no extra cost, but its knobs <b>rebuild the impulse response</b> when moved, so they cannot really be automated: a real-time size sweep is not its thing.</p>
   <p><b>Revival</b> computes the tail sample by sample, so it costs more CPU and in exchange <b>its knobs are alive</b>: the room size can be moved while it sounds, and you hear it move. If what you need is a nice still tail, Revolution; if the reverb has to be <b>part of the performance</b>, this one.</p>
   <div class="gnota">Its natural place, like any reverb's, is a <b>return channel</b>, with Mix at maximum and tracks sending to it. On a channel, the factory Mix is 30 %.</div>
   <div class="gnota"><b>Where the code comes from.</b> All six are implemented <b>from the papers</b> that published them, which is what papers are for, and not ported from any program. What is added on top — the pre-delay, the Mix, the DC blocker, the stereo of the Gardner rooms, which are mono in the original and are decorrelated here by reading the output line at two points — is stated here and not passed off as anyone's design.</div>
   <div class="gnota"><b>What is NOT verified:</b> that it sounds like a Lexicon. The topology, the decay times, the echo density and the colour are measured; "it sounds like the box" is a judgement by ear, as with Gristleler and FMDrums.</div>`,
    notas: {
      alg: 'Which algorithm generates the tail: PLATE and HALL are Dattorro\'s tank, ROOM S/M/L Gardner\'s three rooms and FDN 8 an eight-line network with a Hadamard matrix. It changes the whole topology and with it the knobs the panel shows.',
      size: 'Scales every delay in the algorithm, that is, the size of the place. It can be moved while it sounds.',
      decay: 'How long the tail takes to fall 60 dB, in real seconds: each algorithm derives its feedback from its own lap time so the knob means the same in all six. ROOM L has a floor of about 2.4 s, because its lap lasts nearly four tenths and a large room cannot have a short tail.',
      damp: 'How much the room eats the highs on each bounce. It is a cutoff, not a volume: it darkens the tail without dimming it.',
      bw: 'Bandwidth. PLATE and HALL only: the tank\'s input filter, that is, how much treble gets into the reverb. Lowering it darkens the tail from the start, not as it decays.',
      diff: 'How much the allpasses spread what comes in. Low leaves single echoes audible; high melts them into a cloud. At its factory value the algorithms run with the diffusion they have in print. It reaches 0.80 and not 1: the control scales the paper’s coefficients up from that 0.70, and past that point the input diffuser goes over 1 and starts oscillating instead of diffusing.',
      mod: 'On PLATE and HALL, how much the tank\'s two modulated allpasses move; on FDN 8, how much its eight lines move. It is what removes the metallic timbre of a still tail, because the resonances stop sitting still; overdone it reads as a wavering tuning.',
      refl: 'ROOM S/M/L only: the balance between the room\'s early taps and the loop output. Upwards the first reflections weigh more and the room sounds closer; downwards, the tail.',
      pre: 'Silence between the direct sound and the reverb. It separates the source from the room and improves intelligibility.',
      mix: 'Proportion between dry and reverberated. On a return channel, at the maximum.'
    } },

  'fx-reverb': { t: 'Revolution', busca: 'revolution reeeverb reverb room tail predelay brightness convolution',
    h: `<p>Convolution reverb with a generated tail. Its natural place is a return channel, to share it between tracks rather than putting one on each channel.</p>
   <p>The tail is <b>generated</b> —noise that dies away over the Size, with the shape Decay sets and filtered according to Brightness— and the reverb convolves it with what comes in. That is why, every time a knob moves, the whole tail is rebuilt: its knobs are for setting it and leaving it still, not for sweeping it while it plays. For a reverb whose knobs move live, there is <b>Revival</b>.</p>
   <div class="gnota"><b>Brightness</b> changes the tail's colour and not its level: the response is compensated by its own energy, so darkening it does not dim it. The same goes for <b>Size</b> and <b>Pre-delay</b>: a longer tail spreads the same energy over more time, so it does not sound louder, only longer.</div>`,
    notas: {
      size: 'The room’s size: how long the impulse response lasts.',
      decay: 'The shape of the decay within the length Size sets. Low, the tail holds almost to the end; high, it falls fast and stays at the start.',
      pre: 'Pre-delay: silence between the direct sound and the reverb. It separates the source from the room and improves intelligibility.',
      tone: 'The tail’s brightness. Low values darken it, like a room with curtains.',
      mix: 'Proportion between dry and reverberated. On a return channel, at the maximum.',
      out: 'Level at the device’s output, from −24 to +12 dB. At 0 dB it changes nothing.'
    } },

  'fx-chorus': { t: 'Chorus', busca: 'chorus widen stereo modulation',
    h: `<p>Two delayed and modulated voices that thicken and widen.</p>
   <p>Each voice sits on one side of the stereo field and has its own LFO, started a quarter of a cycle apart: that way the two move in different directions and the chorus sounds wide, not just panned.</p>
   <div class="gnota">The excursion is bounded so that the delay never goes below zero: at high depth the modulation is still a whole wave instead of sitting flat for half a cycle.</div>`,
    notas: {
      rate: 'Speed of the modulation. Slow undulates, fast vibrates.',
      depth: 'How much the delay varies. More depth, more detuning and more width.',
      mix: 'How much of the two modulated voices is added to the signal. The dry never disappears completely: at the maximum it stays at 60 %.',
      out: 'Level at the device’s output, from −24 to +12 dB. At 0 dB it changes nothing.'
    } },

  'fx-util': { t: 'Util', busca: 'utility gain width stereo phase mono crossover bass low frequency rumble high pass subsonic slope filter',
    h: `<p>The three operations that are not an effect but are needed constantly: <b>gain</b>, stereo <b>width</b> and <b>phase inversion</b>. It is also the checking tool: setting the width to −1 listens to the mix in mono, which is how phase cancellations are found.</p>
   <p><b>CROSSOVER</b> splits the width by frequency. At <b>OFF</b> the width moves the whole signal. With a frequency, <b>narrowing</b> —WIDTH below 0— narrows only what lies <b>below</b> the crossover, and <b>widening</b> —above 0— widens only what lies <b>above</b> it. The first takes the lows to mono and keeps bass and kick still in the centre without touching the rest; the second opens the highs without the low end spilling out.</p>
   <p>The split is a <b>24 dB per octave Linkwitz-Riley</b>, and the mid goes through the same phase turn its two halves add up to: with WIDTH at 0 neither the image nor the tone changes, whatever the crossover.</p>
   <p><b>RUMBLE</b> is a high pass, from 10 to 200 Hz, to remove what lies below what is playing: knocks on the microphone stand, an air conditioner's hum, the boom of a stage. It comes before everything else, and at <b>OFF</b> it does not touch the signal. <b>SLOPE</b> chooses how hard it cuts: <b>12</b>, <b>24</b> or <b>48 dB per octave</b>, always Butterworth, so at the control's frequency the signal is 3 dB down with any of the three. A steeper slope cleans closer to the cutoff, at the price of turning the phase of what lies just above it more.</p>`,
    notas: {
      gain: 'Clean gain, with no colouring.',
      anch: 'Stereo width. The control is bipolar: at rest it points up and reads 0, the original; to the left it narrows down to mono at −1, and to the right it widens by exaggerating the difference between channels, up to double at +1. With a CROSSOVER set, narrowing acts only below it and widening only above it.',
      wf: 'Crossover frequency for the width. At OFF, the width acts on the whole signal.',
      rmb: 'Cutoff frequency of the high pass. At OFF it filters nothing. At the control’s frequency the signal is 3 dB down.',
      rpd: 'How hard RUMBLE cuts below its frequency: 12, 24 or 48 dB per octave.',
      inv: 'Inverts the signal’s polarity.'
    } },

  'fx-shavr': { t: 'Shavr', busca: 'dj filter one knob low pass high pass sweep resonance slope club',
    h: `<p><b>Shavr</b> is the filter of a DJ mixer: <b>one knob</b>. Turned to the <b>left</b> it closes a <b>low pass</b> —the highs go first and then everything else—; to the <b>right</b> it opens a <b>high pass</b> —the lows go—; and in the <b>centre</b> it does nothing.</p>
   <p>The centre really is nothing: with the knob less than 2 % away from the centre the signal comes out <b>as it went in, sample for sample</b>, so it can be left on a track or on the master at no cost. Past that 2 %, the filter fades in while its cutoff is still at the far end, so going from nothing to something is not heard. A double click puts it back in the centre.</p>
   <p>The travel is in octaves: the low pass goes down from 20 kHz to 30 Hz and the high pass up from 20 Hz to 12 kHz. The big knob shows the side —<b>LP</b> or <b>HP</b>— and the cutoff, or <b>OPEN</b>.</p>
   <h3>Tone</h3>
   <p><b>Resonance</b> lifts a peak at the cutoff, the «whistle» of the club sweep. It comes in with the cutoff: over the first stretch of travel it rises from nothing to what is set, so the filter does not whistle at the very top as soon as it engages. <b>Slope</b> chooses <b>12 dB</b> per octave —gentler, more of what is left is heard— or <b>24 dB</b> —sharper—; changing it while playing crossfades from one to the other. The display draws the curve that is playing.</p>
   <div class="gnota">It delays nothing: it is a trapezoidal state-variable filter, which takes its cutoff moving at every sample without clicks. Automating the knob or mapping it to a controller is the natural use.</div>`,
    notas: {
      f: 'The filter knob. To the left, low pass; to the right, high pass; near the centre —under 2 %— it filters nothing and the signal comes out as it is.',
      res: 'The peak at the cutoff. It comes in with the travel of the knob, so in the centre it is not heard.',
      pend: '12 or 24 dB per octave. Changing it while playing crossfades in 20 ms.',
      out: 'The output level. At 0 dB and with the knob in the centre, Shavr changes nothing.'
    } },

  'fx-pdbox': { t: 'PdFX', busca: 'pure data pd puredata patch libpd else cyclone max for live externals macros abstractions effect viewer view play bang toggle slider',
    h: `<p><b>PdFX</b> carries <b>Pure Data</b> inside: a real Pd —Pd vanilla 0.56 with libpd, plus the <b>ELSE</b> and <b>cyclone</b> libraries, compiled to WebAssembly— that runs a patch as an effect on the track. Audio comes in through <code>[adc~ 1 2]</code> and goes out through <code>[dac~ 1 2]</code>, in stereo. Each PdFX has its own Pd: two patches never step on each other even if they use the same names.</p>
   <h3>The patch</h3>
   <ul>
     <li><b>The name</b>, when pressed, opens the <b>factory patches</b>: reverbs, delays, modulation, pitch, filters, distortion and dynamics built with ELSE, cyclone and Pd objects. Below it shows the author and the licence of what is playing.</li>
     <li><b>LOAD</b> opens a <code>.pd</code> from your computer. If it uses abstractions of yours (other <code>.pd</code> files it uses as objects), choose them at the same time: PdFX takes as the main one the file no other uses. The ELSE, cyclone and Pd abstractions are already inside.</li>
     <li>The patch and its files <b>are saved in the project</b>: it opens the same on another computer, without the file.</li>
     <li>If Pd cannot create an object —an external that is not compiled in—, the panel says which.</li>
   </ul>
   <h3>Seeing it and playing it</h3>
   <p><b>VIEW</b>, next to the name, opens the patch in a separate window, drawn the way Pd draws it, and lets you play it as in Pd with the patch running: the <b>bangs</b>, <b>toggles</b>, <b>sliders</b> and radios, the number boxes (dragging, or clicking them and typing the figure with Return), the messages and the ELSE knobs. A click on a subpatch or an abstraction opens it in a tab. The window talks to the same Pd that plays, so what you touch is heard at once; it also works in the browser, with no Pd installed.</p>
   <ul>
     <li>What you touch holds while it plays, as in Pd: it is not saved in the project and does not go into an export. What has to stay goes in a macro.</li>
     <li>Keys go to Pd, except Space, which starts and stops. The wheel scrolls; with ⌘ it zooms in and out. <b>FIT ALL</b> makes it all fit, and <b>CONSOLE</b> shows what the patch writes with <code>[print]</code> and Pd's errors.</li>
     <li>Whatever a library draws with its own Tcl code does not show; everything from Pd and the ELSE objects does.</li>
     <li>The viewer and EDIT are not open at once: opening one closes the other.</li>
   </ul>
   <h3>Editing it while it plays</h3>
   <p>In DAWning for Mac, <b>EDIT</b> opens the patch in the <b>desktop Pd</b> window —Pd vanilla 0.56 or later, in Applications— hooked to the Pd that plays inside PdFX: what you change in the window sounds at once. Changes are saved in the project on their own, half a second later. <b>⌘Z</b> in the Pd window undoes in Pd, as always; in DAWning it undoes what was saved, each run of changes at once, and the window shows the patch as it was. If the patch declares new macros, they show up on the panel. Your own abstractions open and save the same way; the ELSE, cyclone and Pd ones can be looked at, but changes to them are not saved.</p>
   <p>Closing the patch window ends the editing, and so does quitting Pd (⌘Q). Save As saves in the project, like Save. Open, New, DSP and Pd's audio and MIDI settings do nothing: the audio is DAWning's. The objects' help is not inside.</p>
   <h3>The macros</h3>
   <p>Up to <b>eight controls</b>, the ones the patch declares. A patch declares them with one comment per control and receives them with <code>[r dw.p1]</code>…<code>[r dw.p8]</code>:</p>
   <p><code>dw.p1 Cutoff 20 20000 Hz log 2000</code></p>
   <p>That is: the macro, the name (with <code>_</code> instead of spaces), the minimum, the maximum, the unit (<code>-</code> if it has none), the curve (<code>lin</code>, <code>log</code> or <code>int</code>) and the value it starts at. An <code>[r dw.pN]</code> without a comment is a macro from 0 to 1. Macros are automated, MIDI-mapped and modulated like any DAWning control. The song tempo reaches the patch through <code>[r dw.tempo]</code>.</p>
   <h3>What it does not do</h3>
   <ul>
     <li>In the browser it does not let you edit the patch: you edit it in desktop Pd and load it again.</li>
     <li>It only loads text files: a patch that reads samples from disk will not find them.</li>
     <li>No network, no MIDI ports of its own, no Gem, no externals beyond ELSE and cyclone, and no more than two channels.</li>
   </ul>
   <div class="gnota">When a patch opens, Pd is set up on the audio thread: with a big patch you may hear a short dropout at that moment, not afterwards. With no patch, PdFX lets the sound through unchanged.</div>` },
  'fx-roteq': { t: 'RotEQ', busca: 'phase rotator all pass allpass group delay bass kick peak crest align polarity',
    h: `<p><b>RotEQ</b> is a <b>phase rotator</b>: a cascade of up to eight second-order <b>all-pass</b> filters, all at the same frequency. It changes the magnitude of nothing —the spectrum comes out identical— but it <b>delays the lows relative to the highs</b>: it turns the phase around the <b>Frequency</b>, 180° per stage there and 360° per stage from one end to the other.</p>
   <h3>What it is for</h3>
   <ul>
     <li><b>Lowering peaks without touching the sound.</b> A voice or a bass with a very lopsided waveform has peaks higher than its level; turning the phase spreads the wave out and the peak drops —sometimes 2 or 3 dB— without it sounding different. It leaves more headroom for the compressor and the limiter.</li>
     <li><b>Fitting the kick with the bass.</b> When two low ends partly cancel, rotating one of them in the zone where they clash brings the weight back without moving anything in time.</li>
     <li><b>Joining two microphones</b> on the same source that do not match in phase in one zone: Align lines them up in time, and RotEQ fixes what is left by frequency.</li>
   </ul>
   <p><b>Stages</b>, from 0 to 8: how many times it turns. <b>Frequency</b>: where it turns. <b>Q</b>: how fast it turns around it; high, the turn is packed into a narrow stretch. <b>Polarity</b> also flips the whole signal.</p>
   <p>The display draws the phase wrapped in ±180° and shows how much it turns from end to end and the <b>group delay</b> at the Frequency, which is how late the lows arrive in that zone.</p>
   <p><b>LEARN</b> finds the controls for you: with the song playing, it listens to three seconds of what comes in and tries, without touching the audio and with the filter's own maths, many combinations of <b>Stages</b>, <b>Frequency</b> and <b>Q</b>. It keeps the one that lowers the peak the most, in one undo step, and says how many dB it came down. If nothing lowers it by at least a tenth of a dB, it changes nothing. <b>Polarity</b> does not change the peak, so it leaves it alone. If the song was stopped, it starts it and stops it; pressing it again cancels. It searches for the stretch it hears: if the track changes a lot, learn on its loudest part.</p>
   <div class="gnota">It comes with <b>zero stages</b>: inserting it and not touching it changes nothing, not even the phase. Changing the stages or the polarity while playing crossfades the old output with the new one; it delays nothing, because an all-pass has no latency —what it has is group delay, which depends on frequency—.</div>`,
    notas: {
      et: 'How many all-passes are in cascade, from 0 to 8. Each one turns 360° from end to end. With 0, the signal comes out as it is.',
      f: 'The frequency the phase turns around: there, 180° per stage.',
      q: 'How concentrated the turn is: high, it turns fast over a narrow stretch; low, slowly and widely.',
      pol: 'Flips the whole signal. Changing it while playing crossfades in 10 ms.'
    } },

