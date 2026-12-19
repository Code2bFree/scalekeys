# ScaleKeys

A small, self-contained browser instrument. Play 45 notes from your computer keyboard or tap the on-screen keys, then save an idea as MIDI for Ableton.

## Run

Open [timehackerslab.com/scalekeys](https://www.timehackerslab.com/scalekeys), or `scalekeys.html` in a modern browser. No install or build step is needed. Click or play a key to enable sound.

## Play

- Start low on the **Z → /** row, then climb through the **A**, **Q**, and **1** rows. The on-screen labels show each key and its note. You can also tap or click keys, or focus an on-screen key and press Enter or Space.
- **Scale** keeps every key in the selected **Key** and major or minor **Scale**. **Free** plays consecutive chromatic notes.
- **Note names** (**♯** or **♭**) spells the notes below as sharps (D♯) or flats (E♭), to match the app you play into. It is remembered. The **Key** menu always shows both names (D♯/E♭).
- Choose a **Sound**, adjust **Volume**, and use **Start octave** to move the range. The upper octave is limited where needed to keep every note in MIDI's pitch range.
- Press **Esc** or **All notes off** to release held notes.

The first visit opens in **Scale / C Major / Synth lead**, with sharps and volume at **70**. After that the browser remembers your settings, MIDI out and channel included.

## Record to MIDI

Click **Record**, then play. A red dot and timer show that recording is active. The piano roll below the keyboard shows notes live, with higher pitches above lower ones and time scrolling to the right.

Click **Stop** to save `scalekeys-<date-time>.mid`. Held notes are closed at Stop, and the first note starts at time zero. The roll stays visible until the next recording. An empty take creates no file.

Drag the `.mid` file into an **Ableton MIDI track**, then choose an instrument in Ableton. The file contains editable notes and their timing; it does not contain the page's synthesized audio, sound choice, or volume setting. Export uses Standard MIDI File type 0, channel 1, 480 ticks per quarter note, 120 BPM, and velocity 100.

## Play into Ableton or Waveform

Open the page in **Chrome** (Safari and embedded pages cannot send MIDI). The first note you play, or **Connect MIDI**, makes Chrome ask for MIDI; once allowed, the page connects by itself. **MIDI out** starts on the Mac's **IAC Driver Bus 1** (else the first output) and **Channel** 1. Change either under the keyboard. Each key press sends a note-on (velocity 100) and each release a note-off, so another app hears ScaleKeys like a piano keyboard. Notes stop when you change the output or channel, press Esc or **All notes off**, or leave the page.

To reach another Mac, join the two Macs with a MIDI network session in Audio MIDI Setup. The page has a collapsible step-by-step guide for that and for the same Mac (IAC Driver), for Ableton Live 12 and Waveform.

## Contact

For questions or feedback, open a [GitHub Issue](https://github.com/Code2bFree/scalekeys/issues).

Email: musicvenusian@gmail.com

## License

[MIT](LICENSE)
