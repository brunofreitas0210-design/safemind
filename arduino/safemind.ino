const int PIN_TEMP = A0, PIN_FC = A1, PIN_GSR = A2;
const int PIN_BTN = 2, PIN_MOTOR = 6;
const int PIN_R = 9, PIN_G = 10, PIN_B = 11;

void setRGB(int r, int g, int b) {
  analogWrite(PIN_R, r);
  analogWrite(PIN_G, g);
  analogWrite(PIN_B, b);
}

void setup() {
  Serial.begin(9600);
  pinMode(PIN_BTN, INPUT_PULLUP);
  pinMode(PIN_MOTOR, OUTPUT);
  pinMode(PIN_R, OUTPUT);
  pinMode(PIN_G, OUTPUT);
  pinMode(PIN_B, OUTPUT);
}

void loop() {
  float volts = analogRead(PIN_TEMP) * 5.0 / 1023.0;
  float tempC = (volts - 0.5) * 100.0;
  int bpm = map(analogRead(PIN_FC), 0, 1023, 50, 140);
  int gsr = map(analogRead(PIN_GSR), 0, 1023, 0, 100);
  bool apoio = (digitalRead(PIN_BTN) == LOW);

  int pontos = 0;
  if (bpm >= 100) pontos++;
  if (bpm >= 120) pontos++;
  if (gsr >= 60) pontos++;
  if (gsr >= 80) pontos++;
  if (tempC >= 37.5) pontos++;

  digitalWrite(PIN_MOTOR, LOW);
  if (apoio) {
    setRGB(0, 0, 255);            // azul: pedido de apoio
    Serial.println("Pedido de apoio acionado");
  } else if (pontos == 0) {
    setRGB(0, 255, 0);            // verde: calmo
  } else if (pontos <= 2) {
    setRGB(255, 120, 0);          // amarelo: atenção
    digitalWrite(PIN_MOTOR, HIGH); // vibra: pausa respiratória
    delay(300);
    digitalWrite(PIN_MOTOR, LOW);
  } else {
    setRGB(255, 0, 0);            // vermelho: estresse
  }

  Serial.print("Temp: "); Serial.print(tempC);
  Serial.print(" C | FC: "); Serial.print(bpm);
  Serial.print(" bpm | GSR: "); Serial.println(gsr);
  delay(700);
}
