# Football Biomechanics
Meridian prototype. One practice session, four drills, twenty players, and the gym session from the same day: movement, load and biomechanics, with every number tied to the drill it came from and compared with the player's own normal over 8 weeks.

All data is demo data. Recorded numbers live in `demo-data.js`, generated from the demo workbook:

    python3 -I build_data.py path/to/workbook.xlsx

Single reps (one cut, one stop) are simulated in `data.js` so there is something to replay. They average to the workbook's numbers for each drill. A blank in the workbook means not measured and shows as a dash.

Every drill and clip card shows a still from `media/`, chosen by drill and by action in `stills.js`. Nothing plays. To change a picture, replace the file or its name there and every page follows. 11v11 also has key moments, live play against stoppages, and a comparison with a match.

Biomechanics opens on a close-up from `media/close/`, chosen by movement and drill and mirrored when the rep was on the other leg. Angles are only ever drawn on the figure (Side-on, Front-on), so they always match the numbers beside it.
