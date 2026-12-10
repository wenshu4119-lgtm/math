Option Explicit

Dim filesystem, shell, scriptDirectory, powershell, commandLine
Set filesystem = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
scriptDirectory = filesystem.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = filesystem.GetParentFolderName(scriptDirectory)
powershell = shell.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\WindowsPowerShell\v1.0\powershell.exe"
commandLine = Quote(powershell) & " -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File " & _
    Quote(filesystem.BuildPath(scriptDirectory, "backup_all.ps1")) & " -Trigger Scheduled"
WScript.Quit shell.Run(commandLine, 0, True)

Function Quote(value)
    Quote = Chr(34) & value & Chr(34)
End Function
