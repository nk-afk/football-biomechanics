"""Turns the demo workbook into demo-data.js (the only file that holds recorded numbers).
Run again whenever the workbook changes:   python3 -I build_data.py path/to/workbook.xlsx
Blank cells stay null: blank means "not measured", never zero."""
import json, os, sys
import openpyxl

wb = openpyxl.load_workbook(sys.argv[1], data_only=True)

def recs(name):
    rows = list(wb[name].iter_rows(values_only=True))
    return [dict(zip(rows[0], r)) for r in rows[1:] if r[0] is not None]

def pick(row, fields):
    out = {}
    for key, col in fields.items():
        if col not in row:
            raise SystemExit('Column missing from the workbook: ' + col)
        out[key] = row[col]
    return out

M, B, L = 'MOVEMENT · ', 'BIOMECH · ', 'LOAD · '
DRILL = {
    'min': 'Minutes', 'dist': 'Total distance (m)', 'hs': 'High-speed running >19.8 km/h (m)', 'sp': 'Sprint distance >25.2 km/h (m)', 'sprints': 'Sprints (n)',
    'acc': 'Accelerations >3 m/s²', 'dec': 'Decelerations >3 m/s²', 'top': 'Top speed (km/h)', 'brake': 'Peak deceleration (m/s²)', 'cutL': 'Cuts left (n)', 'cutR': 'Cuts right (n)',
    'plantL': M + 'Cuts planted left (%)', 'hi': M + 'High-intensity cuts (n)', 'cin': M + 'Approach speed into cuts (km/h)', 'cout': M + 'Exit speed after cuts (km/h)', 'hard': M + 'Hard stops ≤ -5 m/s² (n)',
    'lands': M + 'Landings (n)', 'strikes': M + 'Ball strikes (n)', 'near': B + 'Actions close to camera (n)',
    'lkL': B + 'Landing knee bend L (°)', 'lkR': B + 'Landing knee bend R (°)', 'liL': B + 'Landing knee inward L (°)', 'liR': B + 'Landing knee inward R (°)',
    'sk': B + 'Support-knee bend at ball contact (°)', 'st': B + 'Trunk lean at ball contact (°)', 'strikeL': B + 'Struck with left (%)',
    'pkL': B + 'Plant-knee bend L (°)', 'pkR': B + 'Plant-knee bend R (°)', 'piL': B + 'Knee inward at plant L (°)', 'piR': B + 'Knee inward at plant R (°)', 'pt': B + 'Trunk lean at plant (°)',
    'bk': B + 'Braking-knee bend (°)', 'brakeL': B + 'Braked on left (%)', 'tt': B + 'Trunk lean at top speed (°)', 'stepL': B + 'Step length L (m)', 'stepR': B + 'Step length R (m)'}
SESSION = {
    'pos': 'Position', 'tracking': 'Tracking', 'peak': 'Own peak (km/h)', 'refMpm': 'Match ref m/min', 'refHs': 'Match ref HS m/min', 'refAd': 'Match ref acc+dec/min',
    'cuts': M + 'Cuts (n)', 'plantL': M + 'Cuts planted left (%)', 'hi': M + 'High-intensity cuts (n)', 'hout': M + 'Exit speed after high-intensity cuts (km/h)', 'hard': M + 'Hard stops ≤ -5 m/s² (n)',
    'liL': B + 'Landing knee inward L (°)', 'liR': B + 'Landing knee inward R (°)', 'pkL': B + 'Plant-knee bend L (°)', 'pkR': B + 'Plant-knee bend R (°)', 'piL': B + 'Knee inward at plant L (°)', 'piR': B + 'Knee inward at plant R (°)',
    'sk': B + 'Support-knee bend at ball contact (°)', 'bk': B + 'Braking-knee bend (°)', 'tt': B + 'Trunk lean at top speed (°)', 'step': B + 'Step length L − R (cm)'}
GYM = {'programme': 'Programme', 'sets': L + 'Sets done / planned', 'vol': L + 'Volume load (kg)', 'top': L + 'Back squat top set (kg)', 'prev': L + 'Prevention work done (%)'}
EX = {'name': 'Exercise', 'sets': L + 'Sets done / planned', 'reps': L + 'Reps done / planned', 'top': L + 'Top set (kg)', 'vol': L + 'Volume (kg)', 'rest': L + 'Mean rest (s)',
      'rom': M + 'Range of motion (°)', 'time': M + 'Rep time (s)', 'kbL': B + 'Knee bend L (°)', 'kbR': B + 'Knee bend R (°)', 'kiL': B + 'Knee inward L (°)', 'kiR': B + 'Knee inward R (°)',
      'hfL': B + 'Hip flexion L (°)', 'hfR': B + 'Hip flexion R (°)', 'trunk': B + 'Trunk lean (°)'}
SET = {'ex': 'Exercise', 'set': 'Set', 'leg': 'Leg', 'status': 'Status', 'plan': L + 'Reps planned', 'reps': L + 'Reps done', 'kg': L + 'Load (kg)', 'rest': L + 'Rest before set (s)', 'rom': M + 'Range of motion (°)', 'time': M + 'Rep time (s)',
       'kbL': B + 'Knee bend L (°)', 'kbR': B + 'Knee bend R (°)', 'kiL': B + 'Knee inward L (°)', 'kiR': B + 'Knee inward R (°)', 'hfL': B + 'Hip flexion L (°)', 'hfR': B + 'Hip flexion R (°)', 'trunk': B + 'Trunk lean (°)'}
G, T = 'GYM · ', 'TRAINING · '
WEEK = {
    'i': 'Week index', 'top': G + 'Back squat top set (kg)', 'vol': G + 'Volume load (kg)', 'prev': G + 'Prevention work done (%)', 'sqd': G + 'Squat depth (°)', 'ssL': G + 'Split-squat depth L (°)', 'ssR': G + 'Split-squat depth R (°)',
    'nord': G + 'Nordic break angle (°)', 'djkL': G + 'Drop-jump knee bend at landing L (°)', 'djkR': G + 'Drop-jump knee bend at landing R (°)', 'djiL': G + 'Drop-jump knee inward L (°)', 'djiR': G + 'Drop-jump knee inward R (°)',
    'ssiL': G + 'Split-squat knee inward L (°)', 'ssiR': G + 'Split-squat knee inward R (°)', 'sshL': G + 'Split-squat hip flexion L (°)', 'sshR': G + 'Split-squat hip flexion R (°)',
    'dist': T + 'Distance (m)', 'hs': T + 'High-speed running (m)', 'ad': T + 'Acc + dec (n)', 'cuts': T + 'Cuts (n)', 'plantL': T + 'Cuts planted left (%)', 'hi': T + 'High-intensity cuts (n)', 'hout': T + 'Exit speed after high-intensity cuts (km/h)',
    'liL': T + 'Landing knee inward L (°)', 'liR': T + 'Landing knee inward R (°)', 'pkL': T + 'Plant-knee bend L (°)', 'pkR': T + 'Plant-knee bend R (°)', 'piL': T + 'Knee inward at plant L (°)', 'piR': T + 'Knee inward at plant R (°)',
    'sk': T + 'Support-knee bend at ball contact (°)', 'bk': T + 'Braking-knee bend (°)', 'tt': T + 'Trunk lean at top speed (°)', 'step': T + 'Step length L − R (cm)', 'stage': 'U01 stage'}

sheet = {'players': {}, 'exercises': {}, 'rtp': {'sides': [], 'game': []}}
for r in recs('Players'):
    sheet['players'][r['Player']] = {'session': pick(r, SESSION), 'drills': {}, 'weeks': [], 'gym': None, 'exercises': [], 'sets': []}
for r in recs('Player_Drill'):
    d = pick(r, DRILL)
    if d['brake'] is not None: d['brake'] = abs(d['brake'])
    sheet['players'][r['Player']]['drills'][r['Drill']] = d
for r in recs('Weekly_history'): sheet['players'][r['Player']]['weeks'].append(pick(r, WEEK))
for r in recs('Gym_Players'): sheet['players'][r['Player']]['gym'] = pick(r, GYM)
for r in recs('Gym_Player_Exercise'): sheet['players'][r['Player']]['exercises'].append(pick(r, EX))
for r in recs('Gym_Sets'): sheet['players'][r['Player']]['sets'].append(pick(r, SET))
for r in recs('Gym_Exercises'): sheet['exercises'][r['Exercise']] = {'plan': r['Prescription'], 'load': r['Load'], 'purpose': r['Purpose'], 'key': r['Key position'].replace("Point she can't hold", 'Break point')}
game = False
for r in list(wb['RTP_U01'].iter_rows(min_row=2, values_only=True)):
    if r[0] is None or r[0].startswith('Weeks of rehab'): continue
    if r[0].startswith('Game demand'): game = True; continue
    if game: sheet['rtp']['game'].append({'label': r[0], 'before': r[1], 'now': r[2], 'pct': r[3]})
    else: sheet['rtp']['sides'].append({'label': r[0], 'L': r[1], 'R': r[2], 'preL': r[4], 'preR': r[5]})

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'demo-data.js')
with open(out, 'w') as f:
    f.write('/* GENERATED by build_data.py from the demo workbook. Do not edit by hand. null = not measured. */\nwindow.BIO_SHEET = ' + json.dumps(sheet, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('players', len(sheet['players']), '· bytes', os.path.getsize(out))
