/* Arduino lessons for the Coding Lab (extracted from the original game) */
window.CODE_LEVELS = {
            1: {
                title: "Level 1: Basic Code",
                correctCode: `void setup() {
    // put your setup code here, to run once:
    pinMode(13, OUTPUT);
}

void loop() {
    // put your main code here, to run repeatedly:
    digitalWrite(13, HIGH);
    delay(1000);
    digitalWrite(13, LOW);
    delay(1000);
}`,
                wordBlocks: [
                    "void setup() {",
                    "    // put your setup code here, to run once:",
                    "    pinMode(13, OUTPUT);",
                    "}",
                    "",
                    "void loop() {",
                    "    // put your main code here, to run repeatedly:",
                    "    digitalWrite(13, HIGH);",
                    "    delay(1000);",
                    "    digitalWrite(13, LOW);",
                    "    delay(1000);",
                    "}"
                ],
                instructions: {
                    en: "Hardware: LED anode to digital pin 13, LED cathode to resistor, then to GND. If you use the built-in board LED, no external wiring is needed. In setup(), pinMode(13, OUTPUT) sets pin 13 as output. In loop(), digitalWrite(13, HIGH) turns the LED on, delay(1000) waits 1 second, digitalWrite(13, LOW) turns it off, and delay(1000) waits 1 second.",
                    hi: "Hardware: LED ka lambai wala pin digital pin 13 se jodein, chhota pin resistor ke through ground se jodein. Agar aap built-in board LED use kar rahe hain toh extra wiring nahi chahiye. setup() mein pinMode(13, OUTPUT) pin 13 ko output banata hai. loop() mein digitalWrite(13, HIGH) LED ko on karta hai, delay(1000) 1 second ke liye rukta hai, digitalWrite(13, LOW) LED ko off karta hai, aur delay(1000) fir rukta hai."
                }
            },
            2: {
                title: "Level 2: Blink LED",
                correctCode: `void setup() {
    pinMode(13, OUTPUT);
}

void loop() {
    digitalWrite(13, HIGH);
    delay(1000);
    digitalWrite(13, LOW);
    delay(1000);
}`,
                wordBlocks: [
                    "void setup() {",
                    "    pinMode(13, OUTPUT);",
                    "}",
                    "",
                    "void loop() {",
                    "    digitalWrite(13, HIGH);",
                    "    delay(1000);",
                    "    digitalWrite(13, LOW);",
                    "    delay(1000);",
                    "}"
                ],
                instructions: {
                    en: "Hardware: LED anode to pin 13, cathode to resistor and then GND. setup() sets pin 13 as OUTPUT. loop() uses digitalWrite(13, HIGH) to turn LED on, delay(1000) to keep it on for 1 second, digitalWrite(13, LOW) to turn it off, and delay(1000) again. This creates a blink.",
                    hi: "Hardware: LED ka anode pin 13 se jodein, cathode resistor ke through GND se jodein. setup() pin 13 ko OUTPUT set karta hai. loop() digitalWrite(13, HIGH) se LED ko on karta hai, delay(1000) 1 second ke liye rukta hai, digitalWrite(13, LOW) se LED ko off karta hai, aur delay(1000) phir rukta hai. Yeh blink banata hai."
                }
            },
            3: {
                title: "Level 3: Blink Multiple LEDs",
                correctCode: `void setup() {
    pinMode(13, OUTPUT);
    pinMode(12, OUTPUT);
    pinMode(11, OUTPUT);
}

void loop() {
    digitalWrite(13, HIGH);
    digitalWrite(12, LOW);
    digitalWrite(11, LOW);
    delay(500);

    digitalWrite(13, LOW);
    digitalWrite(12, HIGH);
    digitalWrite(11, LOW);
    delay(500);

    digitalWrite(13, LOW);
    digitalWrite(12, LOW);
    digitalWrite(11, HIGH);
    delay(500);
}`,
                wordBlocks: [
                    "void setup() {",
                    "    pinMode(13, OUTPUT);",
                    "    pinMode(12, OUTPUT);",
                    "    pinMode(11, OUTPUT);",
                    "}",
                    "",
                    "void loop() {",
                    "    digitalWrite(13, HIGH);",
                    "    digitalWrite(12, LOW);",
                    "    digitalWrite(11, LOW);",
                    "    delay(500);",
                    "",
                    "    digitalWrite(13, LOW);",
                    "    digitalWrite(12, HIGH);",
                    "    digitalWrite(11, LOW);",
                    "    delay(500);",
                    "",
                    "    digitalWrite(13, LOW);",
                    "    digitalWrite(12, LOW);",
                    "    digitalWrite(11, HIGH);",
                    "    delay(500);",
                    "}"
                ],
                instructions: {
                    en: "Hardware: three LEDs each with a resistor, connected to pins 13, 12, and 11. All LED cathodes should go to common ground. setup() sets pins 13, 12, and 11 as OUTPUT. loop() turns only one LED on at a time for 500 ms, then moves to the next LED to create a rotating blink effect.",
                    hi: "Hardware: teen LEDs ko resistor ke saath pin 13, 12, aur 11 se jodein. Sab LED cathode common ground se jani chahiye. setup() pins 13, 12, 11 ko OUTPUT set karta hai. loop() ek samay par sirf ek LED on karta hai 500 ms ke liye, phir doosri par chala jaata hai, jis se ghoomta hua blink effect milta hai."
                }
            },
            4: {
                title: "Level 4: Run DC Motor",
                correctCode: `void setup() {
    pinMode(9, OUTPUT);
}

void loop() {
    analogWrite(9, 255);
    delay(2000);
    analogWrite(9, 128);
    delay(2000);
    analogWrite(9, 0);
    delay(2000);
}`,
                wordBlocks: [
                    "void setup() {",
                    "    pinMode(9, OUTPUT);",
                    "}",
                    "",
                    "void loop() {",
                    "    analogWrite(9, 255);",
                    "    delay(2000);",
                    "    analogWrite(9, 128);",
                    "    delay(2000);",
                    "    analogWrite(9, 0);",
                    "    delay(2000);",
                    "}"
                ],
                instructions: {
                    en: "Hardware: use a DC motor driver or transistor. Arduino pin 9 should connect to the driver input or transistor base (with a resistor). The motor power must come from an external supply, and the motor GND must share ground with the Arduino. setup() sets pin 9 as OUTPUT. loop() writes analog values to pin 9 for full speed, half speed, and stop, each for 2 seconds.",
                    hi: "Hardware: DC motor driver ya transistor ka istemal karein. Arduino pin 9 ko driver input ya resistor ke through transistor base se jodein. Motor power bahar se de aur motor ka ground Arduino ground ke saath common ho. setup() pin 9 ko OUTPUT set karta hai. loop() analogWrite(9, 255) se full speed, 128 se half speed, aur 0 se stop karta hai, har stage 2 second ke liye."
                }
            },
            5: {
                title: "Level 5: Run Multiple DC Motors",
                correctCode: `void setup() {
    pinMode(9, OUTPUT);
    pinMode(10, OUTPUT);
}

void loop() {
    analogWrite(9, 255);
    analogWrite(10, 0);
    delay(2000);

    analogWrite(9, 0);
    analogWrite(10, 255);
    delay(2000);

    analogWrite(9, 128);
    analogWrite(10, 128);
    delay(2000);
}`,
                wordBlocks: [
                    "void setup() {",
                    "    pinMode(9, OUTPUT);",
                    "    pinMode(10, OUTPUT);",
                    "}",
                    "",
                    "void loop() {",
                    "    analogWrite(9, 255);",
                    "    analogWrite(10, 0);",
                    "    delay(2000);",
                    "",
                    "    analogWrite(9, 0);",
                    "    analogWrite(10, 255);",
                    "    delay(2000);",
                    "",
                    "    analogWrite(9, 128);",
                    "    analogWrite(10, 128);",
                    "    delay(2000);",
                    "}"
                ],
                instructions: {
                    en: "Hardware: connect two DC motor driver channels to Arduino pins 9 and 10. Each motor driver channel should have its motor power supply and the motor grounds must share common ground with the Arduino. setup() sets pins 9 and 10 as OUTPUT. loop() alternates one motor on while the other is off, then runs both at half speed, each state for 2 seconds.",
                    hi: "Hardware: do DC motor driver channels ko Arduino pins 9 aur 10 se jodein. Har motor driver channel ke liye motor power supply hona chahiye aur motor grounds Arduino ground ke saath common hone chahiye. setup() pins 9 aur 10 ko OUTPUT set karta hai. loop() pehle ek motor on karta hai jab doosra off hai, fir doosra on karta hai jab pehla off hai, phir dono half speed par chalta hai, har state 2 second ke liye."
                }
            },
            6: {
                title: "Level 6: Ultrasonic Sensor",
                correctCode: `#define trigPin 9
#define echoPin 10

void setup() {
    Serial.begin(9600);
    pinMode(trigPin, OUTPUT);
    pinMode(echoPin, INPUT);
}

void loop() {
    digitalWrite(trigPin, LOW);
    delayMicroseconds(2);
    digitalWrite(trigPin, HIGH);
    delayMicroseconds(10);
    digitalWrite(trigPin, LOW);

    long duration = pulseIn(echoPin, HIGH);
    int distance = duration * 0.034 / 2;

    Serial.print("Distance: ");
    Serial.print(distance);
    Serial.println(" cm");

    delay(100);
}`,
                wordBlocks: [
                    "#define trigPin 9",
                    "#define echoPin 10",
                    "",
                    "void setup() {",
                    "    Serial.begin(9600);",
                    "    pinMode(trigPin, OUTPUT);",
                    "    pinMode(echoPin, INPUT);",
                    "}",
                    "",
                    "void loop() {",
                    "    digitalWrite(trigPin, LOW);",
                    "    delayMicroseconds(2);",
                    "    digitalWrite(trigPin, HIGH);",
                    "    delayMicroseconds(10);",
                    "    digitalWrite(trigPin, LOW);",
                    "",
                    "    long duration = pulseIn(echoPin, HIGH);",
                    "    int distance = duration * 0.034 / 2;",
                    "",
                    "    Serial.print(\"Distance: \");",
                    "    Serial.print(distance);",
                    "    Serial.println(\" cm\");",
                    "",
                    "    delay(100);",
                    "}"
                ],
                instructions: {
                    en: "Hardware: HC-SR04 ultrasonic sensor VCC to 5V, GND to Arduino GND, Trig to pin 9, Echo to pin 10. setup() initializes Serial at 9600 and sets trigPin OUTPUT and echoPin INPUT. loop() sends a pulse on trigPin, reads the pulse duration on echoPin, converts that duration to distance, and prints the result to Serial.",
                    hi: "Hardware: HC-SR04 ultrasonic sensor ka VCC 5V se, GND Arduino GND se, Trig pin 9 se, aur Echo pin 10 se jodein. setup() Serial ko 9600 par initialize karta hai aur trigPin ko OUTPUT, echoPin ko INPUT set karta hai. loop() trigPin par pulse bhejta hai, echoPin se duration padhta hai, duration ko distance mein badalta hai, aur result Serial par print karta hai."
                }
            },
            7: {
                title: "Level 7: For Loop",
                correctCode: `void setup() {
    Serial.begin(9600);
    pinMode(13, OUTPUT);
}

void loop() {
    for(int i = 0; i < 5; i++) {
        digitalWrite(13, HIGH);
        delay(200);
        digitalWrite(13, LOW);
        delay(200);
        Serial.print("Blink #");
        Serial.println(i + 1);
    }
    delay(2000);
}`,
                wordBlocks: [
                    "void setup() {",
                    "    Serial.begin(9600);",
                    "    pinMode(13, OUTPUT);",
                    "}",
                    "",
                    "void loop() {",
                    "    for(int i = 0; i < 5; i++) {",
                    "        digitalWrite(13, HIGH);",
                    "        delay(200);",
                    "        digitalWrite(13, LOW);",
                    "        delay(200);",
                    "        Serial.print(\"Blink #\");",
                    "        Serial.println(i + 1);",
                    "    }",
                    "    delay(2000);",
                    "}"
                ],
                instructions: {
                    en: "Hardware: LED anode to pin 13, cathode to resistor to GND, and open the Serial Monitor over USB. setup() starts Serial at 9600 and sets pin 13 as OUTPUT. loop() uses a for loop to blink the LED 5 times, printing the blink count to Serial on each cycle, then waits 2 seconds before repeating.",
                    hi: "Hardware: LED ka anode pin 13 se jodein, cathode resistor ke through GND se jodein, aur USB ke zariye Serial Monitor kholen. setup() Serial ko 9600 par chalata hai aur pin 13 ko OUTPUT set karta hai. loop() for loop se LED ko 5 baar blink karta hai aur har cycle mein blink count Serial par print karta hai, phir 2 second ke liye rukta hai."
                }
            },
            8: {
                title: "Level 8: Servo Motor",
                correctCode: `#include <Servo.h>

Servo myservo;

void setup() {
    myservo.attach(9);
}

void loop() {
    for(int pos = 0; pos <= 180; pos++) {
        myservo.write(pos);
        delay(15);
    }
    for(int pos = 180; pos >= 0; pos--) {
        myservo.write(pos);
        delay(15);
    }
}`,
                wordBlocks: [
                    "#include <Servo.h>",
                    "",
                    "Servo myservo;",
                    "",
                    "void setup() {",
                    "    myservo.attach(9);",
                    "}",
                    "",
                    "void loop() {",
                    "    for(int pos = 0; pos <= 180; pos++) {",
                    "        myservo.write(pos);",
                    "        delay(15);",
                    "    }",
                    "    for(int pos = 180; pos >= 0; pos--) {",
                    "        myservo.write(pos);",
                    "        delay(15);",
                    "    }",
                    "}"
                ],
                instructions: {
                    en: "Hardware: servo signal wire to pin 9, servo VCC to 5V, servo GND to Arduino GND (common ground). setup() attaches the servo to pin 9. loop() sweeps the servo from 0 to 180 degrees and back to 0 using 15 ms delay steps.",
                    hi: "Hardware: servo signal wire pin 9 se jodein, servo VCC 5V se aur servo GND Arduino GND ke saath common rakhein. setup() servo ko pin 9 se attach karta hai. loop() servo ko 0 se 180 degree tak aur phir 0 degree tak 15 ms step mein chalata hai."
                }
            }
        };
