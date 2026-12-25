# Reads each line of narration.txt aloud with Windows' built-in voice, into raw/computer-01.wav and so on.
Add-Type -AssemblyName System.Speech
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice.SelectVoice("Microsoft Zira Desktop")
$voice.Rate = 0
$raw = (Resolve-Path "submission/video/raw").Path
$number = 0
foreach ($line in Get-Content "submission/video/narration.txt" -Encoding UTF8) {
  $number++
  $voice.SetOutputToWaveFile("$raw\computer-{0:d2}.wav" -f $number)
  # "LabSide" as one word is read oddly, so it is spoken as two. The captions keep the real spelling.
  $voice.Speak($line.Replace("LabSide", "Lab Side"))
}
$voice.Dispose()
