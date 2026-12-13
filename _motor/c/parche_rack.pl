# rack 0.4.8: con carpetas propias, no añadir además TODOS los VST3 del sistema
# (los cargaba uno a uno en el proceso del ayudante; alguno se cuelga o aborta).
undef $/; my $s = <STDIN>;
my $n = ($s =~ s{(\s*)auto system_modules = Hosting::Module::getModulePaths\(\);\s*\n\s*module_paths\.insert\(module_paths\.end\(\), system_modules\.begin\(\), system_modules\.end\(\)\);}
{$1if (scanner->search_paths.empty()) { // parche DAWning: sólo sin carpetas propias$1    auto system_modules = Hosting::Module::getModulePaths();$1    module_paths.insert(module_paths.end(), system_modules.begin(), system_modules.end());$1}});
die "el parche no encaja\n" unless $n == 1; print $s;
