# Football Biomechanics
Meridian prototype. One practice session, four drills, twenty players, and the gym session from the same day: movement, load and biomechanics, with every number tied to the drill it came from and compared with the player's own normal over 8 weeks.

All data is demo data. Recorded numbers live in `demo-data.js`, generated from the demo workbook:

    python3 -I build_data.py path/to/workbook.xlsx

Single reps (one cut, one stop) are simulated in `data.js` so there is something to replay. They average to the workbook's numbers for each drill. A blank in the workbook means not measured and shows as a dash.

Every drill on Sessions has a minute of sample footage (`media/drill-d1…d4`), listed as FOOTAGE in `drillstory.js`. It shows the same kind of drill from another training session, so it never stands for a named player or a measured rep. 11v11 also has key moments, live play against stoppages, and a comparison with a match; the other stills in `media/` are stand-ins.

Player 17 has one real clip (`clips/`), standing in for the named 11v11 cut. Faces and tattoos are blurred. The angles on its freeze frames are read from the frames themselves and are estimates; the numbers beside the video are demo data. Every other rep and player uses the drawn figure.
