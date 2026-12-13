# Football Biomechanics
Meridian prototype. One practice session, four drills, twenty players, and the gym session from the same day: movement, load and biomechanics, with every number tied to the drill it came from and compared with the player's own normal over 8 weeks.

All data is demo data. Recorded numbers live in `demo-data.js`, generated from the demo workbook:

    python3 -I build_data.py path/to/workbook.xlsx

Single reps (one cut, one stop) are simulated in `data.js` so there is something to replay. They average to the workbook's numbers for each drill. A blank in the workbook means not measured and shows as a dash.

The 11v11 drill on Sessions opens with its recording, key moments, live play against stoppages, and a comparison with a match (`drillstory.js`). The images in `media/` are stand-ins: set `src` on the drill there to play a real recording.
