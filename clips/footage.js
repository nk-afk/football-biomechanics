/* One real clip, for Player 17 only: sample footage from another training session, standing in for rep `rep`
   (the named 11v11 cut). Every other rep and player keeps the drawn figure.
   moments: seconds into the clip. read: angles read from the joints found on each freeze frame (MediaPipe Pose,
   in the plane of the picture, one raised camera), so they are estimates and not the player's demo numbers.
   Knee inward is not read: this camera angle cannot show it.
   poses: 2D joints per frame, normalised to the still (x right, y down, visibility); 0 visibility = not drawn. */
window.BIO_FOOTAGE = {
 "clips": [
  {
   "id": "p17-cut",
   "src": "clips/p17-cut.mp4",
   "poster": "clips/p17-cut.jpg",
   "area": "cut",
   "rep": 26,
   "view": "Raised camera",
   "duration": 3.4,
   "moments": {
    "app": 0.76,
    "plant": 2.04,
    "deep": 2.12,
    "exit": 3.04
   },
   "frames": {
    "app": "clips/kino/p17-cut_app.jpg",
    "plant": "clips/kino/p17-cut_plant.jpg",
    "deep": "clips/kino/p17-cut_deep.jpg",
    "exit": "clips/kino/p17-cut_exit.jpg"
   },
   "read": {
    "app": [
     {
      "label": "Trunk lean",
      "draw": "sidebend",
      "v": 18
     }
    ],
    "plant": [
     {
      "label": "Knee bend, left",
      "draw": "knee",
      "v": 24
     },
     {
      "label": "Trunk lean",
      "draw": "sidebend",
      "v": 4
     }
    ],
    "deep": [
     {
      "label": "Knee bend, left",
      "draw": "knee",
      "v": 67
     },
     {
      "label": "Trunk lean",
      "draw": "sidebend",
      "v": 10
     }
    ],
    "exit": [
     {
      "label": "Trunk lean",
      "draw": "sidebend",
      "v": 28
     }
    ]
   }
  }
 ],
 "assign": {
  "p17": [
   "p17-cut"
  ]
 }
};
window.BIO_POSES2D = {"frames":{"p17-cut":{"app":[[0.553,0.2205,1],[0.4267,0.2936,1],[0.6337,0.3279,1],[0.3466,0.4111,0.08],[0.6556,0.4432,0.81],[0.339,0.4121,0.04],[0.7107,0.5156,0.98],[0.4012,0.5027,1],[0.5027,0.5106,1],[0.3324,0.6168,0.31],[0.4378,0.566,0],[0.3343,0.7814,0.59],[0.4216,0.6847,0.01],[0.3473,0.8089,0.77],[0.4234,0.7114,0.06],[0.2833,0.8265,0.42],[0.3813,0.7077,0.01]],"plant":[[0.5273,0.2614,1],[0.5333,0.3732,1],[0.6916,0.3273,1],[0.5329,0.4975,1],[0.6856,0.4501,0.1],[0.5043,0.5975,0.97],[0.6071,0.5287,0.05],[0.5845,0.547,1],[0.671,0.5376,1],[0.4423,0.6369,0.97],[0.6447,0.5827,0.79],[0.3634,0.7571,0.98],[0.7082,0.6713,0.84],[0.3575,0.7869,0.96],[0.7117,0.692,0.84],[0.2879,0.7374,0.92],[0.7114,0.6978,0.68]],"deep":[[0.5232,0.2486,1],[0.5711,0.352,1],[0.644,0.2737,1],[0.5632,0.491,0.87],[0.5536,0.2821,0.04],[0.5399,0.5894,0.73],[0.4158,0.2486,0.6],[0.6267,0.5188,1],[0.6698,0.4865,1],[0.4317,0.5865,0.92],[0.6166,0.5286,0.23],[0.4322,0.7601,0.92],[0.7187,0.6118,0.26],[0.4485,0.7997,0.79],[0.7346,0.6189,0.29],[0.3312,0.7923,0.86],[0.708,0.6469,0.23]],"exit":[[0.5834,0.2504,1],[0.6683,0.2511,1],[0.4323,0.2355,1],[0.6573,0.2933,1],[0.2953,0.3122,1],[0.6455,0.2897,1],[0.242,0.4321,1],[0.5355,0.355,1],[0.4297,0.3375,1],[0.5225,0.444,0],[0.4751,0.3924,0],[0.4903,0.5243,0],[0.4861,0.465,0],[0.4887,0.5253,0],[0.5002,0.474,0],[0.4337,0.5873,0],[0.4653,0.521,0]]}}};
