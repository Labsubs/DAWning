# rack 0.4.8, vst3_instance.cpp: en cada bloque rack SUSTITUÍA el array de
# punteros de canal que reservó el SDK (HostProcessData::prepare) por el del
# llamador; al destruir, el SDK liberaba ese array ajeno y abortaba
# («pointer being freed was not allocated», 29-nov-2026). Ahora se ponen los
# punteros del llamador DENTRO del array del SDK y se devuelven los suyos
# después de process().
undef $/; my $s = <STDIN>; my $n = 0;
$n += ($s =~ s{(\n\s*// Set input buffers\n)}{\n    // parche DAWning: los punteros del SDK, guardados mientras dura process()\n    float* guardaE[32] = {}; float* guardaS[32] = {};$1});
$n += ($s =~ s{bus\.channelBuffers32 = const_cast<float\*\*>\(inputs\);}{for (uint32_t c = 0; c < num_input_channels && c < 32; ++c) { guardaE[c] = bus.channelBuffers32[c]; bus.channelBuffers32[c] = const_cast<float*>(inputs[c]); }});
$n += ($s =~ s{bus\.channelBuffers32 = const_cast<float\*\*>\(outputs\);}{for (uint32_t c = 0; c < num_output_channels && c < 32; ++c) { guardaS[c] = bus.channelBuffers32[c]; bus.channelBuffers32[c] = outputs[c]; }});
$n += ($s =~ s{(\n\s*tresult result = plugin->processor->process\(plugin->process_data\);\n)}{$1    if (num_input_channels > 0) for (uint32_t c = 0; c < num_input_channels && c < 32; ++c) plugin->process_data.inputs[0].channelBuffers32[c] = guardaE[c];\n    if (num_output_channels > 0) for (uint32_t c = 0; c < num_output_channels && c < 32; ++c) plugin->process_data.outputs[0].channelBuffers32[c] = guardaS[c];\n});
die "el parche de los búferes no encaja ($n de 4)\n" unless $n == 4; print $s;
