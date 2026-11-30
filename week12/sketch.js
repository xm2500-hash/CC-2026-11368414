
// A variable to initialize the Image Classifier
let classifier;

// My Teachable Machine model
let imageModelURL = "https://teachablemachine.withgoogle.com/models/3to50UMTH/";

// A variable to hold the video we want to classify
let video;

// Variable for displaying the results
let label = "Model loading...";

// Images of my cat
let idleImg;
let happyImg;
let excitedImg;
let annoyedImg;

async function setup() {
  // Load the model
  classifier = await ml5.imageClassifier(imageModelURL);

  // Load the cat images
  idleImg = await loadImage("images/idle.png");
  happyImg = await loadImage("images/happy.png");
  excitedImg = await loadImage("images/excited.png");
  annoyedImg = await loadImage("images/annoyed.png");

  createCanvas(800, 600);

  // Create the webcam video and hide it
  video = createCapture(VIDEO, { flipped: true });
  video.size(320, 240);
  video.hide();

  // Start detecting objects in the video
  classifier.classifyStart(video, gotResult);

  textSize(24);
}

function draw() {
  background(245, 230, 245);

  // Display the webcam
  image(video, 30, 100, 240, 180);

  // Display the title
  noStroke();
  fill(80, 50, 90);
  textAlign(CENTER);
  textSize(32);
  text("My Virtual Pet", width / 2, 50);

  // Display the classification result
  textSize(18);
  text("I see: " + label, 150, 310);

  // Default cat state
  let catImage = idleImg;
  let message = "Meow...";

  // Cat position and rotation
  let catX = 540;
  let catY = 300;
  let angle = 0;

  // Orange: the cat shakes and moves away
  if (label === "Orange") {
    catImage = annoyedImg;
    message = "Eww! I hate oranges!";

    catX = 565 + sin(frameCount * 0.4) * 10;
    angle = sin(frameCount * 0.4) * 0.08;

  // Cat treat: the cat jumps gently
  } else if (label === "CatTreat") {
    catImage = happyImg;
    message = "Yummy!";

    catY = 300 - abs(sin(frameCount * 0.08)) * 15;

  // Me: the cat jumps excitedly
  } else if (label === "Me") {
    catImage = excitedImg;
    message = "It's you!!";

    catY = 300 - abs(sin(frameCount * 0.18)) * 45;
    angle = sin(frameCount * 0.18) * 0.06;
  }

  // Keep the original image proportions
  let ratio = min(
    400 / catImage.width,
    350 / catImage.height
  );

  // Display and animate the cat
  push();
  translate(catX, catY);
  rotate(angle);
  imageMode(CENTER);

  image(
    catImage,
    0,
    0,
    catImage.width * ratio,
    catImage.height * ratio
  );

  pop();

  // Angry symbol
  if (label === "Orange") {
    textSize(40);
    text("💢", 700, 150);
  }

  // Floating hearts
  if (label === "CatTreat") {
    drawHearts(5);
  }

  // More hearts and stars
  if (label === "Me") {
    drawHearts(10);
    drawStars(6);
  }

  // Display the cat's message
  fill(255);
  rect(320, 500, 440, 60, 15);

  fill(80, 50, 90);
  textSize(24);
  text(message, 540, 538);
}

// Draw floating hearts
function drawHearts(amount) {
  noStroke();

  for (let i = 0; i < amount; i++) {
    let x = 540 + sin(i * 2.4) * 180;
    let y = 440 - (frameCount * 1.5 + i * 45) % 320;

    let heartSize = 25 + sin(i) * 8;

    fill(240, 120, 170);
    textSize(heartSize);
    text("♥", x, y);
  }
}

// Draw moving stars
function drawStars(amount) {
  noStroke();

  for (let i = 0; i < amount; i++) {
    let x = 540 + cos(i * 2.4) * 170;
    let y = 420 - (frameCount * 2 + i * 60) % 300;

    let starSize = 24 + sin(frameCount * 0.1 + i) * 8;

    fill(245, 190, 70);
    textSize(starSize);
    text("✦", x, y);
  }
}

// A function to run when we get the results
function gotResult(results) {
  label = results[0].label;
}
