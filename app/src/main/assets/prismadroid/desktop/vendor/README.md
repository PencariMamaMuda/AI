# Local xterm.js vendor assets

The full-screen terminal renderer is an optional local vendor bundle. On a machine with Node.js/npm and registry access, run `bash tools/fetch_xterm_assets.sh` from the project root. The script downloads pinned xterm.js 5.5.0 and addon-fit 0.10.0 browser bundles and their license files into this directory.

Without these files, PrismaDroid now falls back to a basic line-oriented Termux PTY console. Normal shell commands remain usable, but full-screen terminal applications (for example editors or interactive system monitors), ANSI cursor positioning, and accurate terminal resizing require the xterm.js assets.

The Android app loads these local files only; it does not fetch scripts from a CDN at runtime.
