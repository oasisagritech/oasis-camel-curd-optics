# Camel Curd Optics

An offline Oasis Agritech research prototype for testing whether a small, gently tilted side sample can help a cheesemaker decide when to cut camel-milk curd. Release 0.1.1 includes a video viewer, dimensioned bench kit, trial protocol and a component-recovery calculator. The three videos are modeled. Hardware repeatability, predictive accuracy and saleable yield have yet to be measured.

## Start the lab

Extract the complete project ZIP first. From the folder containing this README, run:

```powershell
python serve.py --port 8870
```

Open [the local lab](http://127.0.0.1:8870/). Use Ctrl+C in the terminal to stop. Python 3 and a desktop browser with H.264 playback and requestVideoFrameCallback are required. Chrome on Windows was tested. The server uses loopback; processing, fonts and demo videos are local. External literature and Oasis navigation links require internet. Open the printable sheet directly or choose Print in your browser.

1. Select **Modeled · Weak gel** and **Analyze full clip**. Keep the tab visible for five seconds. Expect about 12 analysis pixels (4.8 modeled mm). The firmer example gives about 3 px (1.2 modeled mm). No firmness estimate or cut instruction follows from those values.
2. Select **Modeled · Camera shake**. The corrected peak is about 0 px, yet the fixed stripe moves. Expect **Measurement unusable**. The shared time slider under **What moved?** compares the weak and shake clips at the same instant.
3. Under **Open a video**, choose [the weak MP4](website/products/camel-curd-optics/examples/modeled-weak-v1.mp4) as if importing a file. Imported clips start with blank scale and release. Analyze once, open the metadata panel and import [the example CSV](website/products/camel-curd-optics/examples/modeled-reference-v1.csv). Export JSON. Compare with the [recorded unusable export](website/products/camel-curd-optics/examples/modeled-unusable-observation-v1.json). Enter 2.5 vertical analysis px/mm and 0.55 s release for this fixture only; rerun to recover the usable feature.
4. For your own clip, enter the observed release time and scale. Position both tracking boxes over positive-contrast horizontal edges. Watch for reflections, camera movement and bubbles. Enter clock lag, temperatures and recipe/sample IDs. Label modeled uploads explicitly. A manual score and an optional reference can be exported even when optical analysis is unavailable.

## Measurement contract

The detector resamples decoded frames to 320 × 180 and finds the strongest dark-to-light vertical gradient averaged across a narrow horizontal strip. Positions are vertical **analysis pixels**. The first readable frame supplies the level baseline. For each frame subtract the marker's vertical travel from the surface's vertical travel. The feature is the maximum absolute corrected displacement during the first 2.00 seconds after the level stop is reached. Pixel-to-mm scale must be measured vertically on the resampled view, in the plane of motion. A usable recording includes level baseline before lifting and at least two seconds following release. Maximum clip duration is 30 s.

The narrow strip sizes and contrast threshold (15/255), minimum eight frames, timing checks and marker excursion limit (2 analysis px) are provisional engineering settings. Single-edge tracking can mistake a reflection or cup rim for a surface. A single vertical marker cannot establish rotation, depth motion, zoom stability or horizontal alignment. Review the synchronized overlay and select **Measurement unusable** if a frame follows the wrong edge. The manual flag overrides the optical state in the export; the underlying optical trace is retained. A flat or missing signal, repeated identical decoded images, large timestamp gaps and missing geometric calibration can invalidate a reading. A timing witness helps distinguish an immobile specimen from frozen footage. Browser frame callbacks observe presented frames; compressed duplicate frames may differ numerically, and rendering load can skip frames. Use the media timestamps for the trace.

References are optional two-column UTF-8 CSVs. Header `time_s,storage_modulus_Pa` records rheometer storage modulus; `time_s,firmness_N` records a force-probe measurement. Times are nonnegative, strictly increasing seconds from clip start. The readout shows the most recent reading and its observed time. Supply the actual method, geometry and settings. Record duplicate reference measurements on the trial sheet. The software retains raw values in their original units. No fitted dairy model, sensor feed or automatic vat command is included.

## Kit, trial and economics

The pendulum-cradle bench test (water and gel standards, no milk) is preregistered on OSF before any data: [10.17605/OSF.IO/AHR7F](https://doi.org/10.17605/OSF.IO/AHR7F). A [virtual run of that bench test](sim/README.md) checks the tracking and frame rate before the jig is built.

The design, study plan and limitations are written up as a technical report: Haddad H. *Camel Curd Optics: a pendulum-cradle optical rig for testing whether the settling response of a small curd sample can inform cutting time in camel-milk cheesemaking*. Zenodo, 2026. [10.5281/zenodo.24877882](https://doi.org/10.5281/zenodo.24877882).

- [Assembly guide and bill of materials](website/products/camel-curd-optics/kit/index.html) · [Complete printable bench-kit ZIP](website/products/camel-curd-optics/bench-kit-v1.zip)
- [Independent firmness calibration and randomized split-batch protocol](website/products/camel-curd-optics/kit/trial.html) · [Blank trial sheet](website/products/camel-curd-optics/kit/sheet.html)
- [Component recovery worked example](website/products/camel-curd-optics/recovery/index.html) · [Input](website/products/camel-curd-optics/recovery/paired-v1.json) · [Expected output](website/products/camel-curd-optics/recovery/expected-v1.json)
- [Product page](website/products/camel-curd-optics/index.html) · [Desktop preview](preview/desktop.png) · [Mobile preview](preview/mobile.png) · [Modeled camera-shake run](preview/camera-shake.png)
- [Production ownership, patch application and Worker compatibility](integration/README.md)

The least expensive physical test uses a borrowed camera and clamp, a fixed stripe, a rigid insert and water. Make five independent resets per standard with the same cup and stroke. If corrected responses overlap the reset spread, check the mount and stop before buying equipment. If they separate repeatably, progress to blinded dairy measurements. Compare against elapsed time and an experienced cheesemaker on independent batches including a reserved later day. Pre-agree quality and accuracy margins with the dairy.

## Run checks and reproduce outputs

From the repository root:

```powershell
node --test tools/test-optics.cjs
python -B -m unittest discover -s website/products/camel-curd-optics/recovery -v
python website/products/camel-curd-optics/recovery/recovery.py website/products/camel-curd-optics/recovery/paired-v1.json
python tools/build_kit.py
python tools/check_site.py
```

Seven optical tests and six recovery tests passed. The site check requests local links and downloads through a fresh server, checks anchors and validates the kit ZIP. In Chrome the clean demo decoded 100 frames per fixture. The [browser results](website/products/camel-curd-optics/examples/expected-v1.json) record the peaks, units, decision and rejection reason. The upload, missing calibration, CSV import, JSON export, shared comparison slider, 1360 px desktop and 390 px mobile layouts were exercised. Browser scheduling and codec differences can affect frame counts or quantize an edge by a pixel. The recovery fixture gives 10→11 kg fresh cheese, 80.0→73.3% protein recovery, and 10.00→9.46 kg yield standardized to 50% moisture.

The app has no JavaScript package installation or remote runtime dependency. To regenerate the MP4 fixtures, the optional Python script `python tools/generate_examples.py` uses NumPy and imageio-ffmpeg with H.264 and drawtext support. Its damped curves illustrate edge tracking; they have no underlying dairy measurements. The fixture generation machine used an available local font, so media bytes may differ across systems.

## Provenance and publication

All sample videos, reference readings and economic fixtures were generated for this project. No external dataset, partner record, private Drive content or article figure is bundled. Font files come from the [Google Fonts repository](https://github.com/google/fonts) under the SIL Open Font License; the corresponding notices are in the product's fonts folder. The papers and manufacturer material are linked in the [research protocol](website/products/camel-curd-optics/kit/trial.html).

Project repository: [oasis-camel-curd-optics](https://github.com/oasisagritech/oasis-camel-curd-optics). The [Oasis product page](https://oasisagritech.org/products/camel-curd-optics/) uses the relative route `/products/camel-curd-optics/`. The integration packet records the pre-publication audit and reproducible coexistence checks.

The product, bench kit and recovery example use the Oasis Hatch visual system. Fonts, drawings and branding assets are bundled for offline use.

## Cite

Haddad H. (2026). Camel Curd Optics v0.1.2 [Software]. Oasis Agritech. https://doi.org/10.5281/zenodo.24847309

This DOI always resolves to the latest archived version.

## Use of AI

Much of this repository (code, designs and documentation) was produced with generative AI tools, including Anthropic's Claude, OpenAI Codex and Google Gemini, under the direction of the author. Check anything here before you rely on it. See [AI-USE.md](.github/AI-USE.md) and [how generative AI was used](https://oasisagritech.org/pricing/#ai).

[`okh.toml`](okh.toml) lists where the parts list, build instructions and design files are, in the machine-readable Open Know-How format, so that open hardware search engines and reviewers (for example under DIN SPEC 3105) can find them.

## License

- Software: MIT, see [LICENSE](LICENSE).
- Hardware design (the cradle CAD in [hardware/](hardware/)): CERN Open Hardware Licence Version 2, Permissive (CERN-OHL-P-2.0), see [LICENSE-HARDWARE.txt](LICENSE-HARDWARE.txt).
- Documentation (this README and the other written guides, protocols and data sheets): Creative Commons Attribution 4.0 (CC BY 4.0), see [LICENSE-DOCS.txt](LICENSE-DOCS.txt).

The [`LICENSES/`](LICENSES/) folder and [`REUSE.toml`](REUSE.toml) record which licence covers each file, in the machine-readable [REUSE](https://reuse.software/) format. Security problems: see [SECURITY.md](.github/SECURITY.md). Contributions: see [CONTRIBUTING.md](.github/CONTRIBUTING.md).

## 3D-printable parts

OpenSCAD source and STL files are in [`hardware/openscad/`](hardware/openscad/). [Turn them in 3D](https://oasisagritech.org/designs/camel-curd-optics/). CAD only: not yet sliced, printed or fit-checked.
