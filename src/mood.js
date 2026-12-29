// One active party. Keep reaction timers in simulation time so pausing is free.
function makeMood(S) {
  const profiles = {
    // seconds before questioning an idle driver, sensitivity, tip, opening line
    friendly: [19, 1, 5, "Chaliye, bhaiya!"],
    talkative: [22, 1, 4, "Roz isi market se jaate ho?"],
    quiet: [20, 1, 3, "Ready, thanks."],
    impatient: [11, 1.1, 2, "Thodi jaldi hai, bhaiya."],
    generous: [25, .85, 9, "Aaraam se chalo, plenty of time."],
    tired: [17, 1.1, 3, "Long shift today. Thoda dheere, please."],
    nervous: [21, 1.3, 4, "Please go slow in this traffic."],
    strict: [15, 1.2, 2, "Seedha jaana, please."]
  };
  let profile, trust, nextChat, quietUntil, cooldowns, idle, reverse, missed,
      brakeTime, swing, lastBrake, lastBlock, lastDanger, lastTurn, chats;

  function start(R) {
    profile = profiles[R.personality] || profiles.friendly;
    trust = (S.money.data.reputation - 50) / 50;
    R.satisfaction = 100;
    R.collision = false;
    R.tip = 0;
    // The offer already accounts for the rider's personality.
    R.patience = Math.min(55, Math.round(R.patience * (1 + .2 * trust)));
    R.deadline = S.clock + R.patience;
    nextChat = quietUntil = idle = reverse = brakeTime = swing = chats = 0;
    missed = false;
    lastBrake = lastBlock = lastDanger = lastTurn = -Infinity;
    cooldowns = {};
  }

  function speak(line, duration = 2.6) {
    S.say(line, duration);
    quietUntil = S.clock + duration;
  }

  function event(name, R) {
    switch (name) {
      case "request":
        return speak(R.to.name + (R.preference === "meter" ? ", meter se chaloge?" : " chaloge, bhaiya?"));
      case "reject":
        if (!R.inTalks || !S.speech || S.clock > R.deadline)
          speak(S.clock > R.deadline ? "Ab der ho gayi. Rehne do." : "Theek hai, koi baat nahi.");
        break;
      case "board":
        if (R.inTalks && S.speech) break;
        return speak(R.luggage === "case" ? "Ek minute, suitcase rakhna hai."
          : R.count > 1 ? "Sab baith gaye?" : "Thanks for stopping.");
      case "ride":
        nextChat = S.clock + (R.personality === "talkative" ? 3.8 : 5.5);
        return speak(trust >= .45 ? "Aapki badi tareef suni hai!"
          : trust <= -.45 ? "Zara sambhal ke chalana, please." : profile[3]);
      case "near":
        if (S.remaining > 0 && S.clock >= quietUntil)
          speak("Bas, aage left pe rokna.", 2);
        break;
      case "arrive":
        return speak("Haan, yahin.", 1);
      case "payment":
        return speak((R.payment === "upi" ? "UPI kar doon?" : "Cash hai, bhaiya.") +
          (R.tip ? " ₹" + R.tip + " tip aapke liye." : ""));
      case "complete":
        return speak(R.rating >= 4 ? "Shukriya! Phir milenge." : "Agli baar thoda sambhal ke.");
      case "cancel":
        return speak("Yahin utar jaate hain. Thanks.");
    }
  }

  function complain(key, points, seconds, line) {
    if (S.clock < cooldowns[key]) return;
    cooldowns[key] = S.clock + seconds;
    const loss = Math.round(points * profile[1] * (1 - .1 * trust));
    const actual=Math.min(loss,S.ride.satisfaction);
    S.ride.satisfaction -= actual;
    const names={impact:'Collision',pass:'Too close',brake:'Hard brake',swerve:'Sharp turn',miss:'Missed stop',detour:'Detour',reverse:'Reversing',idle:'Waiting'};
    if(actual)S.ride.feedback={message:names[key]+" −"+actual+"%",until:S.clock+2.8};
    if (S.clock >= quietUntil || key === "impact" || key === "miss")
      speak(line, 2.1);
    nextChat = S.clock + 6;
  }

  function tick(dt) {
    const R = S.ride, t = S.clock, v = S.v;
    if (S.blocked || S.doorBlocked) lastBlock = t;
    const clear = t - lastBlock > 1.5;
    if (S.hit) {
      R.collision = true;
      complain("impact", 38, 2, "Arre! Lagi toh nahi kisi ko?");
      lastDanger = t;
    } else if (S.danger && v > 10 && S.accel >= 0 && t - lastDanger > 2) {
      complain("pass", 13, 3, "Itna paas se mat niklo!");
      lastDanger = t;
    }
    // The S key always brakes at 10 m/s². Ignore taps and normal stops.
    // Count sustained emergency braking from speed, or immediately gunning
    // the engine after braking. Yielding to traffic clears the observation.
    if (!clear || t - lastDanger < 1) {
      brakeTime = swing = 0;
      lastBrake = lastTurn = -Infinity;
    } else {
      if (S.accel < -8 && v > 3) {
        brakeTime += dt;
        if (brakeTime > .28) lastBrake = t;
        if (brakeTime > .91)
          complain("brake", 8, 3, "Brake thoda aaraam se, please.");
      } else {
        if (S.accel > 3.5 && v > 2 && t - lastBrake < .42)
          complain("brake", 7, 3, "Itne jhatke kyun, bhaiya?");
        brakeTime = 0;
      }
      // Integrate the lateral impulse. Small steering corrections stay free.
      if (v > 7 && Math.abs(S.lateral) > 8) {
        swing += Math.abs(S.lateral) * dt;
        lastTurn = t;
        if (swing > 4)
          complain("swerve", 9, 3, "Easy on the turns, please!");
      } else if (t - lastTurn > .35) swing = 0;
    }
    if (S.remaining < -2.3 && !missed) {
      missed = true;
      complain("miss", 12, 4, "Peechhe reh gaya! " + R.to.name + " tha.");
    }
    if (clear && S.remaining < -14 && v > 1)
      complain("detour", 8, 4, "Please stop! Humein peeche jaana hai.");
    if (S.remaining > 5 && clear) {
      if (v < -.2) reverse += S.distance;
      if (reverse > 3) {
        complain("reverse", 9, 3, "Ulta kyun jaa rahe hain?");
        reverse = 0;
      }
      idle = Math.abs(v) < .15 ? idle + dt : 0;
      if (idle > profile[0] + trust * 5)
        complain("idle", 7, 9, "Bhaiya, ab chalein?");
    } else idle = 0;

    if (t < nextChat || t < quietUntil || S.remaining < 24 || !clear || v < 2 ||
        R.personality === "quiet" || R.satisfaction < 85 || missed) return;
    const chatty = R.personality === "talkative";
    if (chats >= (chatty ? 3 : 1)) return;
    const weatherLine = S.weather === 9 ? "Baarish mein garam chai mil jaaye bas!"
      : S.weather === 8 ? "Subah se kitni bheed hai!" : "Aaj market mein kaafi raunak hai.";
    speak(chats === 0 ? weatherLine : chats === 1 ? "Yahan ki cutting chai try ki hai?"
      : "Do dukaan aage, mast chai milti hai.");
    chats++;
    nextChat = t + 6 - trust;
  }

  function finish(R) {
    const score = R.satisfaction;
    R.rating = Math.min(R.collision ? 3 : 5,
      score >= 92 ? 5 : score >= 77 ? 4 : score >= 57 ? 3 : score >= 32 ? 2 : 1);
    R.tip = R.rating < 4 ? 0 : Math.round((profile[2] + (R.premium ? 3 : 0)) *
      (1 + .4 * trust) * (R.rating === 5 ? 1 : .4));
  }

  return { start, event, tick, finish };
}
