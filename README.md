# homectrl

An ESP32-S3 home automation controller for irrigation and shading.

**Status:** Controller board revision 2 is in manufacturing; firmware and documentation development are in progress. Mechanical components are being printed.

<details>
<summary>Contents</summary>

- `Overview`
- `Hardware`
- `Power`
- `Firmware`
- `Networking and GUI`
- `Mechanical`
- `Known Issues`
- `Gallery`

</details>

---

## Overview

I built homectrl to automate plant irrigation and window shading in my first apartment. The controller combines soil-moisture sensing, float-switch monitoring, pump and stepper-actuator control, local Wi-Fi networking, and a responsive dashboard.

The first revision was manufactured in October 2025. It was an early board with breakout hardware and a development module. Revision 2 integrates the ESP32-S3 and supporting circuits into a purpose-built controller for more reliable long-term use.

<table>
  <tr>
    <td width="50%">
      <img src="media/images/controller_f_3D.png" alt="Homectrl front 3D board render" width="800">
    </td>
    <td width="50%">
      <img src="media/images/controller_b_3D.png" alt="Homectrl back 3D board render" width="800">
    </td>
  </tr>
</table>

*Front and back 3D renders of the homectrl controller board.*

---

## Hardware

The revision 2 electronics consolidate power entry, regulation, MCU support, actuation, sensing, indicators, and USB/serial routing onto one PCB. The system uses the `ESP32-S3-WROOM-1` as the controller, with UART motor control and analog/I2C sensing interfaces.

Subsystem | Component / configuration

MCU | `ESP32-S3-WROOM-1U-N16`, Wi-Fi and BLE, USB-C flashing and serial, BOOT and RESET buttons

Pumps | Two 12V 300mA pump outputs, low-side `AO3400A` MOSFET switches, flyback protection

Stepper | `TMC2209` UART driver, `NEMA 17` motor, `0.11Ω` sense resistors

Soil sensors | Two capacitive soil-moisture sensor inputs with RC filtering

Float switches | Two irrigation-tank level inputs with pull-ups and RC filtering

Light sensor | 4-pin `TSL2591` I2C ambient-light sensor interface

Indicators | RGB LED, status LEDs, 4 kHz passive buzzer

Protection | TVS diode arrays on external analog and I2C connections

**Full hardware spec:** [Controller system specification](media/images/homectrl-spec.png)

---

## Power

Power distribution provides a protected 12V input, switched pump and sensor power, a 5V buck rail, and a 3.3V logic rail. USB-C and the buck converter are combined through dual ideal-diode OR-ing.

Rail / function | Configuration

Entry | 12V 2A barrel jack, plug indicator LED

Protection | PTC fuse, TVS clamp, P-channel reverse-polarity MOSFET, bulk/high-frequency π-filter

Buck | `TPS5405DR`, 12V input to 5V, approximately 490 kHz switching frequency

OR-ing | Dual `LM66100` ideal-diode controllers combine USB 5V and buck 5V

Logic LDO | `MCP1826S`, 5V to 3.3V

Pump power | CMOS high-side switch plus low-side `AO3400A` pump drivers

Sensor power | P-channel switch for controlled 3.3V soil-sensor power

Voltage sensing | `R1 = 100kΩ`, `R2 = 20kΩ`, 12V input / 2V ADC target

<details>
<summary>Power-path and calculation notes</summary>

The positive 12V line is protected by a PTC resettable fuse and TVS diode. A P-channel MOSFET provides reverse-polarity protection with gate-source over-voltage protection. The input uses a 100µF bulk capacitor, ferrite bead, and 0.1µF high-frequency capacitor for EMI filtering.

The `TPS5405DR` buck converter produces 5V from the protected plug rail. A 50kΩ oscillator resistor is documented for approximately 525 kHz; the inductor calculation in the source revision uses approximately 490 kHz and a 10µH inductor.

For the 12V-to-2V divider:

$$
R_2 = \frac{R_1 V_{out}}{V_{batt} - V_{out}}
$$

$$
R_2 = \frac{100\,000 \times 2}{12 - 2}
= 20\,k\Omega
$$

The 5V rail from USB and the buck converter feeds both the ESP32-S3 logic supply path and the pump/actuator interfaces.

</details>

---

## Firmware

Firmware is written in C++ with Arduino and PlatformIO. The code is organized into hardware drivers, RTOS tasks, application managers, and network services; the current implementation runs irrigation and shading tasks alongside WebSocket telemetry.

Layer | Responsibility

HAL drivers | Pump, stepper, soil sensor, float switch, power, and indicator control

RTOS tasks | Irrigation, shading, and scheduled system execution

Core managers | Actuator state and application behavior

Networking | Async HTTP server and WebSocket command/telemetry services

Telemetry | WebSocket packet interval | 100 ms

Build | ESP32-S3 DevKit C-1, Arduino framework, PlatformIO Unity tests

**Full firmware spec:** [Firmware source](firmware/)

---

## Networking and GUI

The ESP32 exposes a local HTTP status endpoint and WebSocket service for dashboard data and commands. The Next.js dashboard renders the live connection state and provides irrigation, shading, and soil-moisture controls.

Endpoint | Protocol / format | Purpose

`http://<controller-ip>/` | HTTP text | Connectivity check; returns `homectrl --online`

`ws://<controller-ip>/ws` | WebSocket JSON | Dashboard telemetry and command transport

The dashboard connects to the controller IP supplied as `?esp=<controller-ip>` or uses `10.0.0.169` as the default.

<details>
<summary>WebSocket command and telemetry schema</summary>

Commands are sent as JSON objects in the form `{"cmd": id, "val": n}`.

Command | ID | Purpose

`IRRIGATE_1` | `0` | Control pump 1

`IRRIGATE_2` | `1` | Control pump 2

`SHADE_DEFAULT` | `2` | Return shading to the default position

`SHADE_PCT` | `3` | Set shading position from 0 to 100 percent

Telemetry fields include controller timestamp/state data and the objects below:

Object | Fields

`PUMP1`, `PUMP2` | `state`, `enable`

`STEP` | `state`, `enable`, `shadePct`

`SMS1`, `SMS2` | `raw`, `moisture`, `hydrated`

`FSW` | `empty`

</details>

---

## Mechanical

The enclosure packages the controller board, actuator wiring, USB-C and barrel-jack ports, vents, and removable lid. It uses M2 standoffs for board mounting and magnetic joints for lid removal.

Assembly | Function

Base | Rounded-rectangular enclosure for the PCB and cable routing

Front panel | Controller status and external service interface

Cover | Removable lid with magnet mounting and RGB LED opening

Ports | USB-C and barrel-jack access

Ventilation | Airflow and weight-management openings

<table>
  <tr>
    <td width="50%">
      <img src="media/images/cad/assembly.png" alt="Homectrl mechanical assembly" width="500">
    </td>
    <td width="50%">
      <img src="media/images/cad/container.png" alt="Homectrl enclosure container" width="400">
    </td>
  </tr>
</table>

*Mechanical assembly and controller enclosure.*

**Full mechanical spec:** [CAD assembly](cad/container/) and [board outline](cad/board/homectrl-v2.step)

---

## Known Issues

Revision 2 is currently being manufactured and has not completed hardware bring-up. Firmware and mechanical integration remain in progress.

<details>
<summary>Errata and planned actions</summary>

As-built condition | Workaround / next action

Hardware revision 2 not yet assembled | Complete PCB assembly and electrical bring-up before validating ratings and motor current

Telemetry and network paths under development | Verify WebSocket packet fields and command behavior against real controller hardware

First revision PCB | Available on the archived `rev-A` branch

</details>

---

## Gallery

<table>
  <tr>
    <td width="50%">
      <img src="media/images/circuits/pwr/power_entry.png" alt="Homectrl power-entry circuit" width="500">
    </td>
    <td width="50%">
      <img src="media/images/circuits/actuators/tmc.png" alt="Homectrl TMC2209 stepper interface" width="500">
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="media/images/circuits/periphs/sens.png" alt="Homectrl soil-moisture sensor interface" width="500">
    </td>
    <td width="50%">
      <img src="media/images/cad/lid.png" alt="Homectrl mechanical lid" width="400">
    </td>
  </tr>
</table>

*Power protection, stepper drive, soil sensors, and the removable enclosure lid.*

---

**Huge thanks to PCBWay for sponsoring the project's first revision.**  
[Check out REV A](https://github.com/jeevan9s/homectrl-sys/tree/rev-A)

---

© 2026 Jeevan Sanchez · License: not specified
