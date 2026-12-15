# Football Biomechanics
Meridian prototype. One practice session, four drills, twenty players, and the gym session from the same day: movement, load and biomechanics, with every number tied to the drill it came from and compared with the player's own normal over 8 weeks.

All data is demo data. Recorded numbers live in `demo-data.js`, generated from the demo workbook:

    python3 -I build_data.py path/to/workbook.xlsx

Single reps (one cut, one stop) are simulated in `data.js` so there is something to replay. They average to the workbook's numbers for each drill. A blank in the workbook means not measured and shows as a dash.

Every drill and clip card shows a still from `media/`, chosen by drill and by action in `stills.js`. The players are the design system's own, running over those stills (`stillvideo.js`); set a real `src` to use video later. To change a picture, replace the file or its name there and every page follows. 11v11 also has key moments, live play against stoppages, and a comparison with a match.

The moment map on 11v11 shows the pitch from above at each key moment. The workbook has no positions, so everyone is placed by hand from the moment's own picture, against its pitch lines, in `SPOTS` (`drillstory.js`). The chosen player's spot and the picture are in `MOMENTS` (`data.js`), which the Movement pitch reads too: change a picture and you change all three. Real tracking would replace that table.

Biomechanics shows the player up close at each key moment, with the body lines and one angle drawn on (`posed.js`). Pictures are in `media/close/`, chosen by movement and drill in `stills.js`; the joints on each are in `poses.js`. To add one: crop it to 1280 x 720, run `tools/joints.swift` on it, and add its line. The number drawn is always the rep's own, so pick a picture whose real angle is close.
