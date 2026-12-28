# homectrl

An ESP32-S3 home automation controller for irrigation and shading.

**Status:** Controller board revision 2 is in manufacturing; firmware and documentation development are in progress. Mechanical components are being printed.

<details>
<summary>Contents</summary>

- [homectrl](#homectrl)
  - [Overview](#overview)
  - [Hardware](#hardware)
  - [Power](#power)
  - [Firmware](#firmware)
  - [Networking and GUI](#networking-and-gui)
  - [Mechanical](#mechanical)
  - [Known Issues](#known-issues)
  - [Folder Structure](#folder-structure)
  - [Gallery](#gallery)

</details>

---

## Overview

I built homectrl to automate plant irrigation and window shading in my first apartment. The controller combines soil-moisture sensing, float-switch monitoring, pump and stepper-actuator control, local Wi-Fi networking, and a responsive dashboard.

The first revision was manufactured in October 2025. It was an early board with breakout hardware and a development module. Revision 2 integrates the ESP32-S3 and supporting circuits into a purpose-built controller for more reliable long-term use.

| Controller | Renders |
|---|---|
| ![Homectrl controller system specification](media/images/homectrl-spec.png) | ![Homectrl back 3D board render](media/images/controller_b_3D.png) |

*Controller system specification and front 3D board render.*

---

## Hardware

The revision 2 electronics consolidate power entry, regulation, MCU support, actuation, sensing, indicators, and USB/serial routing onto one PCB. The system uses the `ESP32-S3-WROOM-1` as the controller, with UART motor control and analog/I2C sensing interfaces.

| Subsystem | Component / configuration |
|---|---|
| MCU | `ESP32-S3-WROOM-1U-N16`, Wi-Fi and BLE, USB-C flashing and serial, BOOT and RESET buttons |
| Pumps | Two 12V 300mA pump outputs, low-side `AO3400A` MOSFET switches, flyback protection |
| Stepper | `TMC2209` UART driver, `NEMA 17` motor, `0.11Ω` sense resistors |
| Soil sensors | Two capacitive soil-moisture sensor inputs with RC filtering |
| Float switches | Two irrigation-tank level inputs with pull-ups and RC filtering |
| Light sensor | 4-pin `TSL2591` I2C ambient-light sensor interface |
| Indicators | RGB LED, status LEDs, 4 kHz passive buzzer |
| Protection | TVS diode arrays on external analog and I2C connections |

**Full hardware spec:** [Controller system specification](media/images/homectrl-spec.png)

---

## Power

Power distribution provides a protected 12V input, switched pump and sensor power, a 5V buck rail, and a 3.3V logic rail. USB-C and the buck converter are combined through dual ideal-diode OR-ing.

| Rail / function | Configuration |
|---|---|
| Entry | 12V 2A barrel jack, plug indicator LED |
| Protection | PTC fuse, TVS clamp, P-channel reverse-polarity MOSFET, bulk/high-frequency π-filter |
| Buck | `TPS5405DR`, 12V input to 5V, approximately 490 kHz switching frequency |
| OR-ing | Dual `LM66100` ideal-diode controllers combine USB 5V and buck 5V |
| Logic LDO | `MCP1826S`, 5V to 3.3V |
| Pump power | CMOS high-side switch plus low-side `AO3400A` pump drivers |
| Sensor power | P-channel switch for controlled 3.3V soil-sensor power |
| Voltage sensing | $R_1=100\,k\Omega$, $R_2=20\,k\Omega$, $V_{plug}=12V$, $V_{out}=2V$ |

<details>
<summary>Power-path and calculation notes</summary>

The positive 12V line is protected by a PTC resettable fuse and TVS diode. A P-channel MOSFET provides reverse-polarity protection with gate-source over-voltage protection. The input uses a 100µF bulk capacitor, ferrite bead, and 0.1µF high-frequency capacitor for EMI filtering.

The `TPS5405DR` buck converter produces 5V from the protected plug rail. A 50kΩ oscillator resistor is documented for approximately 525 kHz; the inductor calculation in the source revision uses approximately 490 kHz and a 10µH inductor.

For the 12V-to-2V divider:

$$R_2=\frac{R_1V_{out}}{V_{plug}-V_{out}}=\frac{100\,k\Omega\times2V}{12V-2V}=20\,k\Omega$$

The 5V rail from USB and the buck converter feeds both the ESP32-S3 logic supply path and the pump/actuator interfaces.

</details>

---

## Firmware

Firmware is written in C++ with Arduino and PlatformIO. The code is organized into hardware drivers, RTOS tasks, application managers, and network services; the current implementation runs irrigation and shading tasks alongside WebSocket telemetry.

| Layer | Responsibility |
|---|---|
| HAL drivers | Pump, stepper, soil sensor, float switch, power, and indicator control |
| RTOS tasks | Irrigation, shading, and scheduled system execution |
| Core managers | Actuator state and application behavior |
| Networking | Async HTTP server and WebSocket command/telemetry services |

| Telemetry | Frequency | Period |
|---|---:|---:|
| WebSocket packet | 10 Hz | 100 ms |

**Full firmware spec:** [Firmware source](firmware/)

---

## Networking and GUI

The ESP32 exposes a local HTTP status endpoint and WebSocket service for dashboard data and commands. The Next.js dashboard renders the live connection state and provides irrigation, shading, and soil-moisture controls.

| Endpoint | Protocol / format | Purpose |
|---|---|---|
| `http://<controller-ip>/` | HTTP text | Connectivity check; returns `homectrl --online` |
| `ws://<controller-ip>/ws` | WebSocket JSON | Dashboard telemetry and command transport |

The dashboard connects to the controller IP supplied as `?esp=<controller-ip>` or uses `10.0.0.169` as the default.

<details>
<summary>WebSocket command and telemetry schema</summary>

Commands are sent as JSON objects in the form `{"cmd": id, "val": n}`.

| Command | ID | Purpose |
|---|---:|---|
| `IRRIGATE_1` | `0` | Control pump 1 |
| `IRRIGATE_2` | `1` | Control pump 2 |
| `SHADE_DEFAULT` | `2` | Return shading to the default position |
| `SHADE_PCT` | `3` | Set shading position from 0 to 100 percent |

Telemetry fields include controller timestamp/state data and the objects below:

| Object | Fields |
|---|---|
| `PUMP1`, `PUMP2` | `state`, `enable` |
| `STEP` | `state`, `enable`, `shadePct` |
| `SMS1`, `SMS2` | `raw`, `moisture`, `hydrated` |
| `FSW` | `empty` |

</details>

---

## Mechanical

The enclosure packages the controller board, actuator wiring, USB-C and barrel-jack ports, vents, and removable lid. It uses M2 standoffs for board mounting and magnetic joints for lid removal.

| Assembly | Function |
|---|---|
| Base | Rounded-rectangular enclosure for the PCB and cable routing |
| Front panel | Controller status and external service interface |
| Cover | Removable lid with magnet mounting and RGB LED opening |
| Ports | USB-C and barrel-jack access |
| Ventilation | Airflow and weight-management openings |

| Assembly view | Container |
|---|---|
| ![Homectrl mechanical assembly](media/images/cad/assembly.png) | ![Homectrl enclosure container](media/images/cad/container.png) |

*Mechanical assembly and controller enclosure.*

**Full mechanical spec:** [CAD assembly](cad/container/) and [board outline](cad/board/homectrl-v2.step)

---

## Known Issues

Revision 2 is currently being manufactured and has not completed hardware bring-up. Firmware and mechanical integration remain in progress.

<details>
<summary>Errata and planned actions</summary>

| As-built condition | Workaround / next action |
|---|---|
| Hardware revision 2 not yet assembled | Complete PCB assembly and electrical bring-up before validating ratings and motor current |
| Telemetry and network paths under development | Verify WebSocket packet fields and command behavior against real controller hardware |
| First revision PCB | Available on the archived `rev-A` branch |

</details>

---

## Folder Structure

| Directory | Contents |
|---|---|
| [`app/`](app/) | Next.js dashboard application |
| [`cad/`](cad/) | Board outlines and mechanical STEP/DFX parts |
| [`firmware/`](firmware/) | ESP32-S3 firmware |
| [`hardware/`](hardware/) | KiCad schematics, PCB files, datasheets, and libraries |
| [`media/`](media/) | Project images and diagrams |
| [`test/`](test/) | Test documentation |

---

## Gallery

| Power and actuation | Sensors and mechanical |
|---|---|
| ![Homectrl power-entry circuit](media/images/circuits/pwr/power_entry.png) | ![Homectrl soil-moisture sensor interface](media/images/circuits/periphs/sens.png) |
| ![Homectrl TMC2209 stepper interface](media/images/circuits/actuators/tmc.png) | ![Homectrl mechanical lid](media/images/cad/lid.png) |

*Power protection, stepper drive, soil sensors, and the removable enclosure lid.*

---

**Huge thanks to PCBWay for sponsoring the project's first revision.**  
[Check out REV A](https://github.com/jeevan9s/homectrl-sys/tree/rev-A)

---

*Jeevan Sanchez, 2026*
