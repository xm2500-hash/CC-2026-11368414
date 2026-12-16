

// Hand Tracking Variables 

// Webcam video
let video;

// Handpose 
let handPose;

// Hand detection results 
let hands = [];

// Current pinching state 
let isPinching = false;

// Previous pinching state 
let wasPinching = false;

// Grab distance threshold 
let grabDistance = 30;  //抓取距离阈值

// Release distance threshold 
let releaseDistance = 40;

// Last successful hand detection time 
let lastHandTime = 0;

// Hand tracking loss tolerance: 300 ms 
let handLostDelay = 300;

// Starting time of the release gesture 
let releaseStartTime = null;

// Release confirmation delay: 100 ms 
let releaseDelay = 100;

// Index fingertip coordinates 
let fingerX = 0;
let fingerY = 0;

// Thumb fingertip coordinates 
let thumbX = 0;
let thumbY = 0;

// Midpoint between the fingertips 
let pinchX = 0;
let pinchY = 0;


// Stores all active stars 
let stars = [];

// Currently grabbed star 
let grabbedStar = null;

// Stores the three jars 
let jars = [];

// Colors of normal stars and matching jars/pink purple blue
let starColors = [
  "#FFA3D5",
  "#B9A0FF",
  "#93D5FF"
];

let score = 0;// Current score 

let combo = 0;// Current combo 

let bestCombo = 0;// Highest combo 

let mistakes = 0;// Number of incorrect placements 

let collectedCount = 0;// Total number of collected stars 

let gameDuration = 60;// 1nin game

let timeLeft = 60;// Remaining game time 

let gameStartTime = 0;// Game starting time in milliseconds 

let gameState = "ready";// Game state: readyplayend

// Indicates whether initialization is complete
let modelReady = false;



// Golden star color 
let goldenColor = "#FFD700";

// Current golden star 
let goldenStar = null;

// Scheduled appearance time 
let nextGoldenTime = 0;

// Golden star lifetime: 8 seconds, even while held.
let goldenLifetime = 8000;

// Golden star movement speed 
let goldenSpeed = 5;

// Background music 
let song;

// Amplitude analyzer
let analysis;

// Current amplitude
let amplitude = 0;

// Smoothed amplitude
let smoothAmplitude = 0;

// Minimum halo size 
let haloMinSize = 0.35;

// Maximum halo size 
let haloMaxSize = 0.85;

// Maximum halo brightness 
let haloBrightness = 0.45;

// Music sensitivity 
let musicSensitivity = 8;

// Fixed background color 
let currentBackground;

//  Setup function

async function setup() {
  createCanvas(windowWidth, windowHeight);
  currentBackground = color("#171426");
// vedio camera
  video = createCapture(VIDEO);
  video.size(800, 600);
  video.hide();

  // Load the Handpose model.
  handPose = await ml5.handPose();

  // Start continuous hand detection.
  handPose.detectStart(video, gotHands);// gohand is the result, 

  // Load music
  song = await loadSound("assets/background.mp3");

  // Set the music volume.
  song.amp(0.5);

  // Initialize amplitude analysis.
  analysis = new p5.Amplitude();
  song.connect(analysis);
  analysis.smooth(0.8);//Smooth the amplitude data

  // Create three jars.
  for (let i = 0; i < 3; i++) {

    jars.push({

      // Distribute the jars evenly.
      x: width * (i + 1) / 4,//into four
      y: height - 150,

      w: 110,//jar size
      h: 110,

      color: starColors[i],

      // Number of collected stars 
      count: 0,
      collectedColors: []
    });
  }

 // Create twelve normal stars
for (let i = 0; i < 12; i++) {
  createStar();
}
  modelReady = true;
}

// gameloop

function draw() {

  drawMusicBackground();

  // Update the game while playing
  if (gameState === "playing") {

    updateTimer();

    // Check again because the timer end the game.
    if (gameState === "playing") {
      updateHand();
      updateGoldenStar();
    }
  }

  for (let jar of jars) {
    drawJar(jar);
  }// Draw  jars.

  // Update and draw all stars
  updateStars();

  // Draw the hand cursor
  if (gameState === "playing") {
    drawHandCursor();
  }

  // Draw the score and timer and bar
  drawUI();

  // Draw the start screen.
  if (gameState === "ready") {
    drawStartScreen();
  }

  if (gameState === "ended") {
    drawEndScreen();
  }

  // Save the current state for the next frame.
  wasPinching = isPinching; 
}



function updateHand() {

  // Check whether a hand is detected.
  if (hands.length === 0) {

    releaseStartTime = null;

    // Release the star only after the tolerance time.
    if (millis() - lastHandTime > handLostDelay) {

      grabbedStar = null;
      isPinching = false;
    }

    return;
  }

  // Record the latest successful detection time.
  lastHandTime = millis();

  // Get the fingertip positions.
  let indexTip = hands[0].index_finger_tip;
  let thumbTip = hands[0].thumb_tip;

  // Mirror and map the coordinates to the canvas.
  fingerX = map(indexTip.x, 0, 800, width, 0);
  fingerY = map(indexTip.y, 0, 600, 0, height);

  thumbX = map(thumbTip.x, 0, 800, width, 0);
  thumbY = map(thumbTip.y, 0, 600, 0, height);

  // Calculate the midpoint between the fingertips
  pinchX = (fingerX + thumbX) / 2;
  pinchY = (fingerY + thumbY) / 2;

  // Calculate distance using the original camera coordinates.
  let fingerDistance = dist(
    indexTip.x,
    indexTip.y,
    thumbTip.x,
    thumbTip.y
  );


  // Detect the grabbing gesture.

  if (!isPinching) {

    if (fingerDistance < grabDistance) {
      isPinching = true;
    }

    releaseStartTime = null;

  } else {

    // Detect the releasing gesture.
    if (fingerDistance > releaseDistance) {

      // Record when the release gesture begins.
      if (releaseStartTime === null) {
        releaseStartTime = millis();
      }

      // Confirm the release after 100 milliseconds.
      if (millis() - releaseStartTime >= releaseDelay) {

        isPinching = false;
        releaseStartTime = null;
      }

    } else {

      releaseStartTime = null;
    }
  }

  // Grab a star only when a new pinch begins.
  if (isPinching && !wasPinching) {
    grabStar();
  }

  // Move or release the grabbed star.
  if (grabbedStar !== null) {

    if (!isPinching) {

      // Check whether the star is collected.
      checkCollection();

      grabbedStar = null;

    } else if (releaseStartTime === null) {

      // Follow the pinch point.
      grabbedStar.x = pinchX;
      grabbedStar.y = pinchY;
    }
  }
}


// Grab Star / 抓取星星

function grabStar() {

  // Initialize the closest distance to infinity.
  let closestDistance = Infinity;
  for (let star of stars) {

    // Calculate the distance to the pinch point.
    let d = dist(
      pinchX,
      pinchY,
      star.x,
      star.y
    );

    // Find the closest star within the grab range

    if (
      d < star.size + 8 && // Add 8 pixels of tolerance 
      d < closestDistance
    ) {

      grabbedStar = star;
      closestDistance = d;
    }
  }
}



//  Create Normal Star 


function createStar() {

  stars.push({

    x: random(50, width - 50),
    y: random(60, max(60, height - 220)),

    // Random size 
    size: random(20, 30),

    // Random color 
    color: random(starColors),

    // Random movement speed 
   speedX: random(-0.7, 0.7),
speedY: random(-0.7, 0.7),

    // Identify this as a normal star.
    isGolden: false
  });
}



// Create Golden Star / 创建金色星星


function createGoldenStar() {

  // Generate a random movement angle.
  let angle = random(TWO_PI);//TWO- PI=2pai

  goldenStar = {

    x: random(50, width - 50),
    y: random(60, max(60, height - 220)),

    size: 18,
    color: goldenColor,

    // Movement speed
    speedX: cos(angle) * goldenSpeed,
    speedY: sin(angle) * goldenSpeed,
    isGolden: true,

    // Remaining lifetime 
    lifeLeft: goldenLifetime,

    // Time of the next direction change.
    nextTurn: millis() + random(400, 900)
  };

  // Add the golden star to the array.
  stars.push(goldenStar);
}
// 14. Golden Star Behavior 


function updateGoldenStar() {

  // Create a golden star at the scheduled time.
  if (goldenStar === null) {

    if (millis() >= nextGoldenTime) {
      createGoldenStar();
    }

    return;
  }

  // Reduce the lifetime even when the star is held
  goldenStar.lifeLeft -= deltaTime;

  // Remove the golden star when its lifetime ends.
  if (goldenStar.lifeLeft <= 0) {

    // Release the expired star if it is held.
    if (grabbedStar === goldenStar) {
      grabbedStar = null;
    }

    // Find the golden star in the array.
    let index = stars.indexOf(goldenStar);

    // Remove 
    if (index !== -1) {
      stars.splice(index, 1);
    }

    // Clear the current golden star
    goldenStar = null;

    // Schedule the next golden star.
    nextGoldenTime = millis() + random(8000, 12000);

    return;
  }

  // Randomly change the movement direction.
  if (millis() >= goldenStar.nextTurn) {

    let angle = random(TWO_PI);

    goldenStar.speedX = cos(angle) * goldenSpeed;
    goldenStar.speedY = sin(angle) * goldenSpeed;

    goldenStar.nextTurn =
      millis() + random(400, 900);
  }
}


// 15. Update and Draw Stars / 更新与绘制星星

function updateStars() {

  // Loop through all stars.
  for (let star of stars) {

    // Move stars only when they are not held.
    if (
      star !== grabbedStar &&
      gameState === "playing"
    ) {

      // Default speed multiplier.
      let speedMultiplier = 1;

      // Apply difficulty only to normal stars.
      if (!star.isGolden) {
        speedMultiplier = getDifficulty();
      }

      // Update the star position.
      star.x += star.speedX * speedMultiplier;
      star.y += star.speedY * speedMultiplier;

      // Define the movement boundarie
      let leftEdge = star.size;

      let rightEdge = max(
        leftEdge,
        width - star.size
      );

      let topEdge = star.size;

      let bottomEdge = max(
        topEdge,
        height - 180 - star.size
      );

      // Bounce off 
      if (star.x < leftEdge) {

        star.x = leftEdge;
        star.speedX = abs(star.speedX);
      }
      if (star.x > rightEdge) {

        star.x = rightEdge;
        star.speedX = -abs(star.speedX);
      }

      // Bounce off 
      if (star.y < topEdge) {

        star.y = topEdge;
        star.speedY = abs(star.speedY);
      }
      if (star.y > bottomEdge) {

        star.y = bottomEdge;
        star.speedY = -abs(star.speedY);
      }
    }

    // Draw the star.
    noStroke();
    fill(star.color);
    drawStar(star.x, star.y, star.size);
  }
}



function checkCollection() {

  // Return if no star is held.
  if (grabbedStar === null) {
    return;
  }

  // Check each jar.

  for (let jar of jars) {

    // Check whether the star is inside the jar.
    let insideJar =
      grabbedStar.x > jar.x - jar.w / 2 &&
      grabbedStar.x < jar.x + jar.w / 2 &&
      grabbedStar.y > jar.y &&
      grabbedStar.y < jar.y + jar.h;

    // Skip this jar if the star is outside.
    if (!insideJar) {
      continue;
    }

    // Check the color match or golden star status.
    let correctColor =
      grabbedStar.color === jar.color ||
      grabbedStar.isGolden;

    if (correctColor) {

      // Award points based on the star type.
      if (grabbedStar.isGolden) {
        score += 30;
      } else {
        score += 10;
      }

  
      combo++;
      collectedCount++;

      // Update the highest combo.
      bestCombo = max(bestCombo, combo);

      // Combo bonuses / 连击奖励
      if (combo === 3) {
        score += 10;
      }

      if (combo === 5) {
        score += 20;
      }

      if (combo === 10) {
        score += 50;
      }
      // Increase the jar's collection count.
      jar.count++;

      // Store the collected star's color.
      jar.collectedColors.push(grabbedStar.color);

      // Find the collected star in the array.
      let index = stars.indexOf(grabbedStar);

      // Remove the collected star.
      if (index !== -1) {
        stars.splice(index, 1);
      }

      // Handle the next star.
      if (grabbedStar.isGolden) {

        // Clear the current golden star.
        goldenStar = null;

        // Schedule the next golden sta
        nextGoldenTime =
          millis() + random(8000, 12000);

      } else {

        // Create a new normal star.
        createStar();
      }

    } else {

      // Deduct 5 points without going below zero.
      score = max(0, score - 5);

      // Reset the combo.
      combo = 0;
      mistakes++;

      // Return the star to a random positio
      grabbedStar.x = random(50, width - 50);

      grabbedStar.y =
        random(60, max(60, height - 220));
    }

    // Stop checking other jars.
    return;
  }
}


function drawJar(jar) {

  // Save the current drawing settings.

  push();

  // Move the coordinate origin to the jar.
  translate(jar.x, jar.y);

  // Create a transparent glass color.
  let glassColor = color(jar.color);
  glassColor.setAlpha(30);

  fill(glassColor);
  stroke(jar.color);
  strokeWeight(2);

  // Draw the main body of the jar.
  rect(-55, 15, 110, 95, 15);

  // Draw the neck of the jar
  rect(-30, 0, 60, 20, 5);

  // Draw the opening of the jar.
  fill(currentBackground);
  ellipse(0, 0, 60, 12);

  // Draw the left glass reflection.
  stroke(255, 120);
  strokeWeight(3);
  line(-43, 45, -43, 80);

  // Draw the right glass reflection.
  stroke(255, 50);
  strokeWeight(2);
  line(43, 45, 43, 65);

  // Draw the collected stars.
  noStroke();

  // Display only the latest twelve collected stars
  let visibleStars = jar.collectedColors.slice(-12);

  for (let i = 0; i < visibleStars.length; i++) {

    // Arrange the stars in rows and columns.
    let x = (i % 4) * 23 - 34.5;

    let y = 94 - floor(i / 4) * 23;

    fill(visibleStars[i]);

    drawStar(x, y, 9);
  }

  // Display the total collection count.
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(14);

  text(jar.count, 0, 30);
  pop();
}


function drawStar(x, y, radius) {

  // Begin drawing a custom shape.
  // 开始绘制自定义形状。
  beginShape();

  // A five-pointed star has ten vertices.
  for (let i = 0; i < 10; i++) {

    // Calculate the angle of each vertex.
    let angle = i * TWO_PI / 10 - HALF_PI;

    let r;

    // Alternate between outer and inner radii.
    if (i % 2 === 0) {

      r = radius;

    } else {

      r = radius * 0.45;
    }

    // Calculate the vertex coordinates.
    let sx = x + cos(angle) * r;
    let sy = y + sin(angle) * r;

    // Add the vertex to the shape.
    vertex(sx, sy);
  }

  // Close the shape.
  endShape(CLOSE);
}


function drawHandCursor() {

  // Do not draw a cursor if no hand 
  if (hands.length === 0) {
    return;
  }

  // Draw a line between the fingertips.
  stroke(255);
  strokeWeight(2);

  line(
    fingerX,
    fingerY,
    thumbX,
    thumbY
  );

  noStroke();

  // Draw the index fingertip.
  fill(180, 20, 220);
  circle(fingerX, fingerY, 15);

  // Draw the thumb fingertip.
  fill(240, 160, 0);
  circle(thumbX, thumbY, 15);
}



function getDifficulty() {

  // Double the speed during the final 20 seconds.
  if (timeLeft <= 20) {
    return 2;
  }

  // Increase the speed to 1.5 during the middle stage.
  if (timeLeft <= 40) {
    return 1.5;
  }

  // Use normal speed during the first 20 seconds.
  // 前20秒使用正常速度。
  return 1;
}



function updateTimer() {

  // Calculate the elapsed game time in seconds.

  let elapsedTime =
    (millis() - gameStartTime) / 1000;

  // Calculate the remaining time.
  timeLeft = max(
    0,
    gameDuration - elapsedTime
  );

  // End the game 
  if (timeLeft <= 0) {

    gameState = "ended";

    // Stop the background music.
    if (song && song.isPlaying()) {
      song.stop();
    }

    // Reset hand gesture states.
    grabbedStar = null;
    isPinching = false;
    wasPinching = false;
    releaseStartTime = null;
  }
}

// 22. Game UI 

function drawUI() {

  push();
  noStroke();

  // Display the current score.
  fill(255);
  textSize(24);
  textAlign(LEFT, TOP);

  text(
    "SCORE: " + score,
    25,
    25
  );

  // Display the combo count.

  fill("#FFD700");
  textSize(20);

  text(
    "COMBO: " + combo,
    25,
    60
  );

  // Display the remaining time.
  fill(255);
  textSize(24);
  textAlign(RIGHT, TOP);

  // Change the timer color during the final 10 seconds.
 
  if (timeLeft <= 10) {
    fill(255, 120, 170);
  }

  text(
    "TIME: " + ceil(timeLeft),
    width - 25,
    25
  );

  // Calculate the progress bar dimensions.

  let barWidth = min(240, width * 0.3);

  let barX = width / 2 - barWidth / 2;

  // Draw the progress bar background.
  fill(255, 30);

  rect(
    barX,
    35,
    barWidth,
    6,
    3
  );

  // Draw the remaining time progress.
  fill("#B9A0FF");

  rect(
    barX,
    35,
    barWidth * timeLeft / gameDuration,
    6,
    3
  );

  pop();
}


// 23. Start Screen 

function drawStartScreen() {

  push();
  noStroke();

  // dark overlay
  fill(15, 12, 30, 200);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);

  // Draw the game title.
  fill("#FFA3D5");
  textSize(50);

  text(
    "STAR COLLECTOR",
    width / 2,
    height / 2 - 100
  );

  fill(255);
  textSize(20);

  text(
    "Pinch to grab the stars.",
    width / 2,
    height / 2 - 25
  );

  text(
    "Drop them into matching jars.",
    width / 2,
    height / 2 + 10
  );

  // Introduce the golden star reward.
  fill(goldenColor);

  text(
    "Golden stars: +30 points!",
    width / 2,
    height / 2 + 50
  );

  fill(255);
  textSize(24);

  // Display the start instruction after loading.
  if (modelReady) {

    text(
      "Press SPACE to Start",
      width / 2,
      height / 2 + 120
    );

  } else {

    // Display the loading message.
    text(
      "Loading Handpose...",
      width / 2,
      height / 2 + 120
    );
  }

  pop();
}


function drawEndScreen() {

  push();
  noStroke();

  // Draw a dark overlay.
  fill(15, 12, 30, 220);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);

  // Display the game-over title.
  fill("#B9A0FF");
  textSize(50);

  text(
    "TIME'S UP!",
    width / 2,
    height / 2 - 100
  );

  // Display the final score label.
  fill(255);
  textSize(24);

  text(
    "FINAL SCORE",
    width / 2,
    height / 2 - 25
  );

  // Display the final score.
  fill("#FFA3D5");
  textSize(70);

  text(
    score,
    width / 2,
    height / 2 + 40
  );

  // Display the restart instruction.
  fill(255);
  textSize(22);

  text(
    "Press R to Play Again",
    width / 2,
    height / 2 + 130
  );

  pop();
}



function startGame() {

  // Prevent the game from starting before loading
  if (!modelReady) {
    return;
  }

  // Reset all score variables.
  score = 0;
  combo = 0;
  bestCombo = 0;
  mistakes = 0;
  collectedCount = 0;

  // Reset the game timer.
  timeLeft = gameDuration;

  // Clear the grabbed star and golden star.
  grabbedStar = null;
  goldenStar = null;

  // Reset hand gesture states.
  isPinching = false;
  wasPinching = false;

  releaseStartTime = null;

  lastHandTime = millis();

  // Reset all jars.
  for (let jar of jars) {

    jar.count = 0;
    jar.collectedColors = [];
  }

  // Clear all existing stars.
  stars = [];

  // Create twelve new normal stars.
  for (let i = 0; i < 12; i++) {
    createStar();
  }

  // Reset music amplitude.
  amplitude = 0;
  smoothAmplitude = 0;

  // Reset the background color.

  currentBackground = color("#171426");

  
  gameStartTime = millis();

  // Schedule the first golden star.
  nextGoldenTime =
    millis() + random(8000, 12000);

  // Change the game state to playing.
  gameState = "playing";

  // Resume the browser audio context.
  if (getAudioContext().state === "suspended") {
    getAudioContext().resume();
  }

  // Play the background music.
  if (song) {

    song.stop();
    song.amp(0.5);
    song.play();
  }
}


function updateMusicAnalysis() {

  // Check whether the background music is playing.
  if (song && analysis && song.isPlaying()) {

    // Get the current amplitude level.
  
    amplitude = analysis.getLevel();

    // Prevent invalid amplitude values.
    if (!Number.isFinite(amplitude)) {
      amplitude = 0;
    }

  } else {

    // Reset amplitude when music is not playing.
    amplitude = 0;
  }

  // Smooth the amplitude for gradual visual changes
  smoothAmplitude = lerp(
    smoothAmplitude,
    amplitude,
    0.08
  );
}



function drawBreathingHalo() {

  // Calculate the music level between zero and one.
 
  let musicLevel = constrain(
    smoothAmplitude * musicSensitivity,
    0,
    1
  );

  // Use music amplitude to control halo size.

  let haloSize = map(
    musicLevel,
    0,
    1,
    min(width, height) * haloMinSize,
    min(width, height) * haloMaxSize
  );

  // Use music amplitude to control halo brightness.
  let brightness = map(
    musicLevel,
    0,
    1,
    0.08,
    haloBrightness
  );

  // Center position / 中心坐标
  let centerX = width / 2;
  let centerY = height / 2;

  // Calculate the radius.
  let radius = max(1, haloSize / 2);

  // Access the Canvas drawing context.
  let ctx = drawingContext;

  // Save the current Canvas settings.
  ctx.save();

  // Create a radial gradient.
  let gradient = ctx.createRadialGradient(
    centerX,
    centerY,
    0,
    centerX,
    centerY,
    radius
  );

  // Transparent center 
  gradient.addColorStop(
    0,
    "rgba(218, 185, 255, 0)"
  );

  gradient.addColorStop(
    0.35,
    "rgba(218, 185, 255, 0)"
  );

  // Soft inner edge 
  gradient.addColorStop(
    0.55,
    `rgba(218, 185, 255, ${brightness * 0.2})`
  );

  // Brightest part of the halo.
  gradient.addColorStop(
    0.70,
    `rgba(218, 185, 255, ${brightness})`
  );

  // Soft outer edge 
  gradient.addColorStop(
    0.85,
    `rgba(218, 185, 255, ${brightness * 0.2})`
  );

  // Transparent outer boundary.
  
  gradient.addColorStop(
    1,
    "rgba(218, 185, 255, 0)"
  );

  // Apply the gradient.

  ctx.fillStyle = gradient;

  // Draw the circular halo.
  ctx.beginPath();

  ctx.arc(
    centerX,
    centerY,
    radius,
    0,
    TWO_PI
  );

  ctx.fill();

  // Restore the Canvas settings.
  ctx.restore();
}


function drawMusicBackground() {

  // Update the amplitude.
  updateMusicAnalysis();

  // Draw the fixed background color.
  background(currentBackground);
  drawBreathingHalo();
}



function keyPressed() {

  // Press SPACE to start the game.
  if (
    key === " " &&
    gameState === "ready"
  ) {

    startGame();

    return false;
  }

  // Press R to restart the game.
  if (
    (key === "r" || key === "R") &&
    gameState === "ended"
  ) {

    startGame();
  }
}


function gotHands(results) {

  // Store the latest hand detection results.
  
  hands = results;
}



function windowResized() {

  // Resize the canvas to match the window.

  resizeCanvas(windowWidth, windowHeight);

  // Update the position of each jar.
  for (let i = 0; i < jars.length; i++) {

    jars[i].x =
      width * (i + 1) / 4;

    jars[i].y =
      height - 150;
  }
}
