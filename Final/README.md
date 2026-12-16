

## **Project Overview**

My final project is Star Collector. It is an interactive game with my favorite night elements
players use hand gestures to grab stars and place them into matching colored jars. There are also special golden stars that give players extra points.
The goal is to collect as many points as possible within 60 seconds. I also used my  favoa=rate super mario music
There are three types of normal stars: pink, purple, and blue. There is also a special golden star that moves much faster.
Each normal star is worth 10 points, while a golden star is worth 30 points and can be placed into any jar. If the player puts a star into the wrong jar, they lose 5 points.
There is also a combo system. Players receive 10 extra points for a combo of 3, 20 extra points for a combo of 5, and 50 extra points for a combo of 10. If the player makes a mistake, the combo resets to zero.
My original inspiration came from Fruit Ninja. At first, I planned to create a cake-cutting game, but I eventually changed my idea for two main reasons.
The first reason was related to code comments. I took a break from developing the cake-cutting game, and when I returned to it, I realized that I had forgotten some of my original ideas and what certain parts of my code were doing because I hadn't written enough comments. This experience taught me the importance of writing clear code comments.
The second reason was that I felt the gameplay was too similar to Fruit Ninja. I wanted to create something more personal and original.
So I decided to change my direction and use some of my favorite visual elements, such as stars, dreamy colors, and the night sky. That's how Star Collector came to life.

For the technical implementation, I combined several techniques that we learned in class throughout this semester.
First, I used ml5 Handpose to detect the positions of the index finger and thumb. I used the dist() function to calculate the distance between the two fingers and the map() function to convert the camera coordinates to the canvas coordinates.
Second, I used p5.Amplitude() from our music visualization assignment to analyze the background music.

My original plan was to give equal importance to music visualization and gameplay, with a 50/50 balance. However, I ended up spending most of my time working on the hand-tracking interaction. Therefore, my next step is to further improve the music visualization in my game.
One of the biggest challenges was the stability of hand tracking. Sometimes, even when I was still pinching my fingers together, the star would suddenly slip away.
To solve this problem, I used different distance thresholds for grabbing and releasing stars. I also added a 300 millisecond tolerance in case the model ost track of my hand, and a 100 millisecond delay to confirm that the player was actually releasing the star.
These adjustments made the hand gesture interaction much more stable and reduced accidental releases.


---

# Heading1
## Heading2
### Heading3
#### Heading4
##### Heading5
###### Heading6

**bold text**

*italicized text*

~~strikethrough text~~

Ordered List:
1. First item
2. Second item
3. Third item

Unordered List:
- First item
- Second item
- Third item

`short code block`

```
extended code block
fun() {
  return 0
}
```

Link:  
[linked text](https://www.example.com)


Image with url:  
![image description](https://dm-gy-6063-2024f-b.github.io/assets/homework/02/clark-espaco-modulado-00.jpg)


Image on repo:  
![image description](./file-name.jpg)


To start a new line, add two spaces at the end of a line, like this:  
this is a new line.


To start a new paragraph, leave an empty line between two lines of text.

This is a new paragraph.
