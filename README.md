![Fracturoids logo](src/assets/textures/fracturoid_logo.png)

# Fracturoids

Fracturoids is a vector-style arcade shooter written in Fracture. Turn, thrust, and coast through a wraparound asteroid field. Break up rocks to score points, steer clear of mines, and collect the pickups left in the debris. A shield can buy you time to line up a shot, while weapons like the spread gun, laser, and gravity bomb give you different ways to clear a path. Your best score carries over between runs.

## Controls

| Action | Input |
| --- | --- |
| Turn left or right | Left and Right arrows, or A and D |
| Thrust forward | Up arrow or W |
| Fire the selected weapon | Hold Space |
| Cycle through available weapons | Tap F |
| Return to the menu | Esc |
| Restart after game over | Enter |

## Build and play

Use the Fracture 0.2.3 toolchain with packaging support and its GLFW and OpenGL modules. From the repository root, run:

```sh
fmake
```

### Install GLFW 3

Install the GLFW runtime on the machine where you will play.

**Linux (Debian or Ubuntu)** — Install the shared library through APT. [Debian package details](https://packages.debian.org/stable/libglfw3)

```sh
sudo apt update
sudo apt install libglfw3
```

On other Linux distributions, use your package manager to install the GLFW 3 runtime that provides `libglfw.so.3`. [GLFW Linux installation guidance](https://www.glfw.org/download.html#linux-and-bsd-binaries)

**Windows x86-64**

1. Select **64-bit Windows binaries** on the [GLFW download page](https://www.glfw.org/download.html#windows-pre-compiled-binaries).
2. Extract the ZIP and locate `glfw3.dll` inside it.
3. Copy the DLL into `bld/windows-x86_64/`, beside `fracturoids.exe`. Keep the DLL with the executable if you move the game.

### Launch the game

On Linux x86-64, launch the game with:

```sh
./bld/linux-x86_64/fracturoids
```

On Windows x86-64, run `bld/windows-x86_64/fracturoids.exe`. The game needs GLFW 3 and an OpenGL-capable graphics driver. Keep the generated `assets/` directory beside the executable when moving a build. It contains the shaders, logo, and local high-score file.

## Credits

Created by Colin J.D. Stewart. Fracturoids uses GLFW for windowing and input and OpenGL for rendering.

## License

Fracturoids is licensed under the [Apache License, Version 2.0](LICENSE).
