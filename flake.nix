{
  description = "Minto — Local-first personal expense tracker (Tauri 2 + Rust + SQLite)";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs { inherit system; };

      # Native C/GTK libraries required by Tauri 2 on Linux
      linuxLibraries = with pkgs; [
        at-spi2-atk
        atkmm
        cairo
        dbus
        gdk-pixbuf
        glib
        glib-networking
        gsettings-desktop-schemas
        gtk3
        harfbuzz
        librsvg
        libsoup_3
        openssl
        pango
        webkitgtk_4_1
      ];

      # Build tools shared across shells
      commonNativeTools = with pkgs; [
        pkg-config
        gobject-introspection
        nodejs_22
        sqlite
        cargo-tauri
      ];

      gtkEnvHook = ''
        export GIO_MODULE_DIR="${pkgs.glib-networking}/lib/gio/modules/"
        export XDG_DATA_DIRS="${pkgs.gsettings-desktop-schemas}/share/gsettings-schemas/${pkgs.gsettings-desktop-schemas.name}:${pkgs.gtk3}/share/gsettings-schemas/${pkgs.gtk3.name}:$XDG_DATA_DIRS"
      '';
    in
    {
      devShells.${system} = {
        # Phase 1–5: Fast Linux Desktop development shell (`nix develop`)
        default = pkgs.mkShell {
          nativeBuildInputs = commonNativeTools ++ (with pkgs; [
            rustc
            cargo
            rustfmt
            clippy
            rust-analyzer
          ]);

          buildInputs = linuxLibraries;

          shellHook = ''
            ${gtkEnvHook}
            echo "🌿 Minto dev shell ready (Linux Desktop)"
            echo "   Rust: $(rustc --version) | Node: $(node --version) | Tauri: $(cargo tauri --version 2>/dev/null || echo 'via npm')"
          '';
        };

        # Phase 6: Android APK cross-compilation shell (`nix develop .#android`)
        # Evaluated lazily so `nix develop` stays fast until we target Android.
        android =
          let
            pkgsAndroid = import nixpkgs {
              inherit system;
              config = {
                allowUnfree = true;
                android_sdk.accept_license = true;
              };
            };
            ndkVersion = "27.0.12077973";
            androidComposition = pkgsAndroid.androidenv.composeAndroidPackages {
              buildToolsVersions = [ "36.0.0" ];
              platformVersions = [ "36" ];
              abiVersions = [ "arm64-v8a" ];
              includeNDK = true;
              ndkVersions = [ ndkVersion ];
            };
            androidSdk = androidComposition.androidsdk;
          in
          pkgsAndroid.mkShell {
            nativeBuildInputs = commonNativeTools ++ [
              pkgsAndroid.jdk21
              pkgsAndroid.rustup
              androidSdk
            ];

            buildInputs = linuxLibraries;

            shellHook = ''
              ${gtkEnvHook}
              export JAVA_HOME="${pkgsAndroid.jdk21.home}"
              export ANDROID_HOME="${androidSdk}/libexec/android-sdk"
              export NDK_HOME="$ANDROID_HOME/ndk/${ndkVersion}"
              export GRADLE_OPTS="-Dorg.gradle.project.android.aapt2FromMavenOverride=$ANDROID_HOME/build-tools/36.0.0/aapt2"
              echo "📱 Minto Android dev shell ready"
              echo "   ANDROID_HOME=$ANDROID_HOME"
              echo "   NDK_HOME=$NDK_HOME"
            '';
          };
      };
    };
}
