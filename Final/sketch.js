// ==============================
// 1. 摄像头与手势识别
// ==============================

let video;
let handPose;
let hands = [];

let isPinching = false;
let wasPinching = false;

// 手势灵敏度
let grabDistance = 30;
let releaseDistance = 40;

// 手部识别容错
let lastHandTime = 0;
let handLostDelay = 300;

// 松手确认时间
let releaseStartTime = null;
let releaseDelay = 100;

// 手指坐标
let fingerX = 0;
let fingerY = 0;
let thumbX = 0;
let thumbY = 0;

let pinchX = 0;
let pinchY = 0;

// 检测面板
let debugDistance = 0;
let showDebug = false;


// ==============================
// 2. 游戏变量
// ==============================

let stars = [];
let grabbedStar = null;
let jars = [];

let score = 0;
// 当前连击次数
let combo = 0;

// 最高连击次数
let bestCombo = 0;

// 错误投放次数
let mistakes = 0;

// 成功收集次数
let collectedCount = 0;

let starColors = [
  "#FFA3D5",
  "#B9A0FF",
  "#93D5FF"
];


// ==============================
// 3. 游戏时间与状态
// ==============================

let gameDuration = 60;
let timeLeft = 60;
let gameStartTime = 0;

// ready / playing / ended
let gameState = "ready";

let modelReady = false;


// ==============================
// 4. 金色星星
// ==============================

let goldenColor = "#FFD700";

let goldenStar = null;

let nextGoldenTime = 0;

// 金色星星存在时间
let goldenLifetime = 8000;

// 金色星星飞行速度
let goldenSpeed = 5;


// ==============================
// 5. 初始化
// ==============================

async function setup() {

  createCanvas(windowWidth, windowHeight);

  video = createCapture(VIDEO);
  video.size(800, 600);
  video.hide();

  handPose = await ml5.handPose();
  handPose.detectStart(video, gotHands);

  // 创建玻璃瓶
  for (let i = 0; i < 3; i++) {

    jars.push({
      x: width * (i + 1) / 4,
      y: height - 150,
      w: 110,
      h: 110,
      color: starColors[i],
      count: 0,
      collectedColors: []
    });
  }

  // 创建普通星星
  for (let i = 0; i < 12; i++) {
    createStar();
  }

  modelReady = true;
}


// ==============================
// 6. 游戏主循环
// ==============================

function draw() {

  background(23, 20, 38);

  // 游戏进行中
  if (gameState === "playing") {

    updateTimer();

    if (gameState === "playing") {

      updateHand();
      updateGoldenStar();
    }
  }

  // 绘制玻璃瓶
  for (let jar of jars) {
    drawJar(jar);
  }

  // 更新与绘制星星
  updateStars();

  // 绘制手指
  if (gameState === "playing") {
    drawHandCursor();
  }

  // 分数和倒计时
  drawUI();

  // 临时检测面板
  if (showDebug) {
    drawDebug();
  }

  // 开始界面
  if (gameState === "ready") {
    drawStartScreen();
  }

  // 结束界面
  if (gameState === "ended") {
    drawEndScreen();
  }

  wasPinching = isPinching;
}


// ==============================
// 7. 手势识别
// ==============================

function updateHand() {

  if (hands.length === 0) {

    releaseStartTime = null;

    if (millis() - lastHandTime > handLostDelay) {

      grabbedStar = null;
      isPinching = false;
    }

    return;
  }

  lastHandTime = millis();

  let indexTip = hands[0].index_finger_tip;
  let thumbTip = hands[0].thumb_tip;

  // 镜像翻转与全屏坐标转换
  fingerX = map(indexTip.x, 0, 800, width, 0);
  fingerY = map(indexTip.y, 0, 600, 0, height);

  thumbX = map(thumbTip.x, 0, 800, width, 0);
  thumbY = map(thumbTip.y, 0, 600, 0, height);

  pinchX = (fingerX + thumbX) / 2;
  pinchY = (fingerY + thumbY) / 2;

  let fingerDistance = dist(
    indexTip.x,
    indexTip.y,
    thumbTip.x,
    thumbTip.y
  );

  debugDistance = fingerDistance;

  // 判断抓取和释放
  if (!isPinching) {

    if (fingerDistance < grabDistance) {
      isPinching = true;
    }

    releaseStartTime = null;

  } else {

    if (fingerDistance > releaseDistance) {

      if (releaseStartTime === null) {
        releaseStartTime = millis();
      }

      if (millis() - releaseStartTime >= releaseDelay) {

        isPinching = false;
        releaseStartTime = null;
      }

    } else {

      releaseStartTime = null;
    }
  }

  // 抓取星星
  if (isPinching && !wasPinching) {
    grabStar();
  }

  // 移动与释放
  if (grabbedStar !== null) {

    if (!isPinching) {

      checkCollection();
      grabbedStar = null;

    } else if (releaseStartTime === null) {

      grabbedStar.x = pinchX;
      grabbedStar.y = pinchY;
    }
  }
}


// ==============================
// 8. 抓取最近的星星
// ==============================

function grabStar() {

  let closestDistance = Infinity;

  for (let star of stars) {

    let d = dist(
      pinchX,
      pinchY,
      star.x,
      star.y
    );

    if (
      d < star.size + 8 &&
      d < closestDistance
    ) {

      grabbedStar = star;
      closestDistance = d;
    }
  }
}


// ==============================
// 9. 生成普通星星
// ==============================

function createStar() {

  stars.push({

    x: random(50, width - 50),
    y: random(60, max(60, height - 220)),

    size: random(20, 30),
    color: random(starColors),

    speedX: random(-0.7, 0.7),
    speedY: random(-0.7, 0.7),

    isGolden: false
  });
}


// ==============================
// 10. 生成金色星星
// ==============================

function createGoldenStar() {

  let angle = random(TWO_PI);

  goldenStar = {

    x: random(50, width - 50),
    y: random(60, max(60, height - 220)),

    size: 18,

    color: goldenColor,

    speedX: cos(angle) * goldenSpeed,
    speedY: sin(angle) * goldenSpeed,

    isGolden: true,

    // 剩余存在时间
    lifeLeft: goldenLifetime,

    // 下次改变方向的时间
    nextTurn: millis() + random(400, 900),

    // 储存拖尾的位置
    trail: []
  };

  stars.push(goldenStar);
}


// ==============================
// 11. 金色星星的特殊行为
// ==============================

function updateGoldenStar() {

  // 当前没有金色星星
  if (goldenStar === null) {

    if (millis() >= nextGoldenTime) {
      createGoldenStar();
    }

    return;
  }

  // 金色星星被抓住后暂停特殊行为
  if (goldenStar === grabbedStar) {

    goldenStar.trail = [];

    return;
  }

  // 减少剩余存在时间
  goldenStar.lifeLeft -= deltaTime;

  // 时间结束后消失
  if (goldenStar.lifeLeft <= 0) {

    let index = stars.indexOf(goldenStar);

    if (index !== -1) {
      stars.splice(index, 1);
    }

    goldenStar = null;

    // 安排下一颗金色星星
    nextGoldenTime =
      millis() + random(8000, 12000);

    return;
  }

  // 随机改变飞行方向
  if (millis() >= goldenStar.nextTurn) {

    let angle = random(TWO_PI);

    goldenStar.speedX =
      cos(angle) * goldenSpeed;

    goldenStar.speedY =
      sin(angle) * goldenSpeed;

    goldenStar.nextTurn =
      millis() + random(400, 900);
  }
}


// ==============================
// 12. 更新所有星星
// ==============================

function updateStars() {

  for (let star of stars) {

    if (
      star !== grabbedStar &&
      gameState === "playing"
    ) {

      // 记录金色星星的拖尾
      if (star.isGolden) {

        star.trail.push({
          x: star.x,
          y: star.y
        });

        if (star.trail.length > 18) {
          star.trail.shift();
        }
      }

      // 当前星星的速度倍率
let speedMultiplier = 1;

// 普通星星随游戏时间加速
if (!star.isGolden) {
  speedMultiplier = getDifficulty();
}

// 更新星星位置
star.x += star.speedX * speedMultiplier;
star.y += star.speedY * speedMultiplier;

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

      // 左边反弹
      if (star.x < leftEdge) {

        star.x = leftEdge;
        star.speedX = abs(star.speedX);
      }

      // 右边反弹
      if (star.x > rightEdge) {

        star.x = rightEdge;
        star.speedX = -abs(star.speedX);
      }

      // 上边反弹
      if (star.y < topEdge) {

        star.y = topEdge;
        star.speedY = abs(star.speedY);
      }

      // 下边反弹
      if (star.y > bottomEdge) {

        star.y = bottomEdge;
        star.speedY = -abs(star.speedY);
      }
    }

    // 绘制金色星星的特殊效果
    if (star.isGolden) {
      drawGoldenEffect(star);
    }

    noStroke();

    // 被抓住时显示白色描边
    if (star === grabbedStar) {

      stroke(255);
      strokeWeight(2);
    }

    fill(star.color);

    drawStar(
      star.x,
      star.y,
      star.size
    );
  }
}


// ==============================
// 13. 金色星星拖尾与发光
// ==============================

function drawGoldenEffect(star) {

  push();

  noStroke();

  // 绘制拖尾
  for (let i = 0; i < star.trail.length; i++) {

    let point = star.trail[i];

    let alpha = map(
      i,
      0,
      18,
      0,
      180
    );

    let size = map(
      i,
      0,
      18,
      2,
      10
    );

    fill(255, 215, 0, alpha);

    circle(
      point.x,
      point.y,
      size
    );
  }

  // 多层透明圆形制作发光
  fill(255, 215, 0, 15);
  circle(star.x, star.y, 65);

  fill(255, 215, 0, 25);
  circle(star.x, star.y, 50);

  fill(255, 215, 0, 40);
  circle(star.x, star.y, 40);

  pop();
}


// ==============================
// 14. 检查收集结果
// ==============================

// 检查星星是否成功收集
function checkCollection() {

  if (grabbedStar === null) {
    return;
  }

  for (let jar of jars) {

    // 判断是否放入玻璃瓶
    let insideJar =
      grabbedStar.x > jar.x - jar.w / 2 &&
      grabbedStar.x < jar.x + jar.w / 2 &&
      grabbedStar.y > jar.y &&
      grabbedStar.y < jar.y + jar.h;

    // 如果没有放入这个瓶子，继续检查
    if (!insideJar) {
      continue;
    }

    // 判断颜色是否正确
    let correctColor =
      grabbedStar.color === jar.color ||
      grabbedStar.isGolden;

    // ==============================
    // 正确投放
    // ==============================

    if (correctColor) {

      // 基础分数
      if (grabbedStar.isGolden) {
        score += 30;
      } else {
        score += 10;
      }

      // 增加连击
      combo++;

      // 增加成功收集数量
      collectedCount++;

      // 记录最高连击
      bestCombo = max(bestCombo, combo);

      // 连击奖励
      if (combo === 3) {
        score += 10;
      }

      if (combo === 5) {
        score += 20;
      }

      if (combo === 10) {
        score += 50;
      }

      // 更新玻璃瓶
      jar.count++;

      jar.collectedColors.push(
        grabbedStar.color
      );

      // 删除被收集的星星
      let index = stars.indexOf(grabbedStar);

      if (index !== -1) {
        stars.splice(index, 1);
      }

      // 金色星星
      if (grabbedStar.isGolden) {

        goldenStar = null;

        nextGoldenTime =
          millis() + random(8000, 12000);

      } else {

        // 补充普通星星
        createStar();
      }

    } else {

      // ==============================
      // 错误投放
      // ==============================

      // 扣除5分，但分数不能低于0
      score = max(0, score - 5);

      // 连击清零
      combo = 0;

      // 记录错误次数
      mistakes++;

      // 星星重新回到天空
      grabbedStar.x = random(50, width - 50);

      grabbedStar.y = random(
        60, max(60, height - 220)
      );
    }

    return;
  }
}



// ==============================
// 15. 绘制玻璃瓶
// ==============================

function drawJar(jar) {

  push();

  translate(jar.x, jar.y);

  let glassColor = color(jar.color);
  glassColor.setAlpha(30);

  fill(glassColor);
  stroke(jar.color);
  strokeWeight(2);

  // 玻璃瓶主体
  rect(-55, 15, 110, 95, 15);

  // 玻璃瓶颈
  rect(-30, 0, 60, 20, 5);

  // 玻璃瓶开口
  fill(23, 20, 38);
  ellipse(0, 0, 60, 12);

  // 左侧反光
  stroke(255, 120);
  strokeWeight(3);
  line(-43, 45, -43, 80);

  // 右侧反光
  stroke(255, 50);
  strokeWeight(2);
  line(43, 45, 43, 65);

  // 显示瓶内最近收集的12颗星星
  noStroke();

  let visibleStars =
    jar.collectedColors.slice(-12);

  for (let i = 0; i < visibleStars.length; i++) {

    let x = (i % 4) * 23 - 34.5;

    let y = 94 - floor(i / 4) * 23;

    fill(visibleStars[i]);

    drawStar(x, y, 9);
  }

  // 收集数量
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(14);

  text(jar.count, 0, 30);

  pop();
}


// ==============================
// 16. 绘制五角星
// ==============================

function drawStar(x, y, radius) {

  beginShape();

  for (let i = 0; i < 10; i++) {

    let angle =
      i * TWO_PI / 10 - HALF_PI;

    let r;

    if (i % 2 === 0) {

      r = radius;

    } else {

      r = radius * 0.45;
    }

    let sx = x + cos(angle) * r;
    let sy = y + sin(angle) * r;

    vertex(sx, sy);
  }

  endShape(CLOSE);
}


// ==============================
// 17. 绘制手指光标
// ==============================

function drawHandCursor() {

  if (hands.length === 0) {
    return;
  }

  stroke(255);
  strokeWeight(2);

  line(
    fingerX,
    fingerY,
    thumbX,
    thumbY
  );

  noStroke();

  fill(180, 20, 220);
  circle(fingerX, fingerY, 15);

  fill(240, 160, 0);
  circle(thumbX, thumbY, 15);
}


// ==============================
// 18. 游戏倒计时
// ==============================

function updateTimer() {

  let elapsedTime =
    (millis() - gameStartTime) / 1000;

  timeLeft = max(
    0,
    gameDuration - elapsedTime
  );

  if (timeLeft <= 0) {

    gameState = "ended";

    grabbedStar = null;

    isPinching = false;
    wasPinching = false;

    releaseStartTime = null;
  }
}


// ==============================
// 19. 游戏UI
// ==============================

function drawUI() {

  push();

  noStroke();
  fill(255);
  textSize(24);

  // 左上角分数
  textAlign(LEFT, TOP);

  text(
    "SCORE: " + score,
    25,
    25
  );
  // 显示当前连击
fill("#FFD700");
textSize(20);

text(
  "COMBO: " + combo,
  25,
  60
);

// 恢复原来的文字设置
fill(255);
textSize(24);

  // 右上角倒计时
  textAlign(RIGHT, TOP);

  // 最后10秒变为粉红色
  if (timeLeft <= 10) {
    fill(255, 120, 170);
  }

  text(
    "TIME: " + ceil(timeLeft),
    width - 25,
    25
  );

  // 上方时间进度条
  let barWidth = min(240, width * 0.3);

  let barX = width / 2 - barWidth / 2;

  fill(255, 30);

  rect(
    barX,
    35,
    barWidth,
    6,
    3
  );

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


// ==============================
// 20. 临时开始界面
// ==============================

function drawStartScreen() {

  push();

  noStroke();

  fill(15, 12, 30, 200);

  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);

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

  fill(goldenColor);

  text(
    "Golden stars: +30 points!",
    width / 2,
    height / 2 + 50
  );

  fill(255);
  textSize(24);

  if (modelReady) {

    text(
      "Press SPACE to Start",
      width / 2,
      height / 2 + 120
    );

  } else {

    text(
      "Loading Handpose...",
      width / 2,
      height / 2 + 120
    );
  }

  pop();
}


// ==============================
// 21. 临时结束界面
// ==============================

function drawEndScreen() {

  push();

  noStroke();
  fill(15, 12, 30, 220);

  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);

  fill("#B9A0FF");
  textSize(50);

  text(
    "TIME'S UP!",
    width / 2,
    height / 2 - 100
  );

  fill(255);
  textSize(24);

  text(
    "FINAL SCORE",
    width / 2,
    height / 2 - 25
  );

  fill("#FFA3D5");
  textSize(70);

  text(
    score,
    width / 2,
    height / 2 + 40
  );

  fill(255);
  textSize(22);

  text(
    "Press R to Play Again",
    width / 2,
    height / 2 + 130
  );

  pop();
}


// ==============================
// 22. 开始或重新开始游戏
// ==============================

function startGame() {

  if (!modelReady) {
    return;
  }

  score = 0;
  combo = 0;
bestCombo = 0;
mistakes = 0;
collectedCount = 0;

  timeLeft = gameDuration;

  grabbedStar = null;
  goldenStar = null;

  isPinching = false;
  wasPinching = false;

  releaseStartTime = null;

  lastHandTime = millis();

  // 清空玻璃瓶
  for (let jar of jars) {

    jar.count = 0;
    jar.collectedColors = [];
  }

  // 重新生成普通星星
  stars = [];

  for (let i = 0; i < 12; i++) {
    createStar();
  }

  // 记录游戏开始时间
  gameStartTime = millis();

  // 第一颗金色星星出现时间
  nextGoldenTime =
    millis() + random(8000, 12000);

  gameState = "playing";
}


// ==============================
// 23. 临时手势检测面板
// ==============================

function drawDebug() {

  push();

  noStroke();
  fill(0, 180);

  rect(15, 65, 290, 115, 8);

  fill(255);
  textSize(18);
  textAlign(LEFT, TOP);

  text(
    "Distance: " + round(debugDistance),
    25, 75
  );

  text(
    "Pinching: " + isPinching,
    25, 100
  );

  text(
    "Grabbed: " + (grabbedStar !== null),
    25, 125
  );

  text(
    "Hands: " + hands.length,
    25, 150
  );

  pop();
}


// ==============================
// 24. 键盘控制
// ==============================

function keyPressed() {

  // 空格开始游戏
  if (key === " " && gameState === "ready") {

    startGame();

    return false;
  }

  // R重新开始
  if (
    (key === "r" || key === "R") &&
    gameState === "ended"
  ) {

    startGame();
  }

  // D显示或隐藏检测面板
  if (key === "d" || key === "D") {

    showDebug = !showDebug;
  }
}


// ==============================
// 25. 获取手势识别结果
// ==============================

function gotHands(results) {

  hands = results;
}


// ==============================
// 26. 自动适应窗口大小
// ==============================

function windowResized() {

  resizeCanvas(windowWidth, windowHeight);

  for (let i = 0; i < jars.length; i++) {

    jars[i].x =
      width * (i + 1) / 4;

    jars[i].y =
      height - 150;
  }
}

// 根据剩余时间决定游戏难度
function getDifficulty() {

  // 最后20秒
  if (timeLeft <= 20) {
    return 2;
  }

  // 中间20秒
  if (timeLeft <= 40) {
    return 1.5;
  }

  // 前20秒
  return 1;
}