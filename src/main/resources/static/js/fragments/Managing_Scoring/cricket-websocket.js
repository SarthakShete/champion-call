console.log("Cricket Web Socket js running....");

const CricketWS = (function () {
  let stompClient = null;
  let matchId = null;
  let onStateUpdate = null;
  let onError = null;
  let onStatusChange = null;
  let scorerSessionToken = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let manuallyClosed = false;

  // Remembers eventIds of balls sent.
  const ballEventIds = [];
  let lastSent = null;

  // Generate a unique event ID.
  function newEventId() {
    if (window.crypto && crypto.randomUUID) {
      return crypto.randomUUID();
    }

    return "evt-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  // ---------------------------------------------------------
  // CONNECT
  // ---------------------------------------------------------
  function connect(id, callback, options) {
    options = options || {};
    matchId = id;
    onStateUpdate = callback;

    scorerSessionToken = options.scorerSessionToken || null;

    onError =
      options.onError ||
      function (msg) {
        console.error(msg);
      };

    onStatusChange = options.onStatusChange || function () {};
    manuallyClosed = false;

    openSocket();
  }

  function openSocket() {
    clearTimeout(reconnectTimer);

    const socket = new SockJS("/ws");
    stompClient = Stomp.over(socket);
    stompClient.debug = null;

    const connectHeaders = {};

    if (scorerSessionToken) {
      connectHeaders.scorerSessionToken = scorerSessionToken;
    }

    stompClient.connect(connectHeaders, onConnected, onDisconnected);
  }

  function onConnected() {
    console.log("WebSocket connected");

    reconnectAttempts = 0;
    onStatusChange("connected");

    stompClient.subscribe(
      "/topic/matches/" + matchId + "/cricket",
      function (message) {
        const state = JSON.parse(message.body);

        if (onStateUpdate) {
          onStateUpdate(state);
        }
      }
    );

    stompClient.subscribe("/user/queue/errors", function (message) {
      handleServerError(message.body);
    });

    loadInitialState();
  }

  function onDisconnected(error) {
    console.error("WebSocket disconnected:", error);

    onStatusChange("disconnected");

    if (!manuallyClosed) {
      scheduleReconnect();
    }
  }

  // ---------------------------------------------------------
  // RECONNECT
  // ---------------------------------------------------------
  function scheduleReconnect() {
    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 15000);

    reconnectAttempts++;
    onStatusChange("reconnecting");

    reconnectTimer = setTimeout(openSocket, delay);
  }

  // ---------------------------------------------------------
  // LOAD INITIAL STATE
  // ---------------------------------------------------------
  function loadInitialState() {
    fetch("/api/public/matches/" + matchId + "/cricket/state")
      .then(function (res) {
        if (!res.ok) {
          throw new Error("Could not load match state (" + res.status + ")");
        }

        return res.json();
      })
      .then(function (state) {
        if (onStateUpdate) {
          onStateUpdate(state);
        }
      })
      .catch(function (err) {
        console.warn(err.message);
      });
  }

  // ---------------------------------------------------------
  // SEND
  // ---------------------------------------------------------
  function send(payload) {
    if (!stompClient || !stompClient.connected) {
      onError("Not connected to the server. Reconnecting...");
      return false;
    }

    stompClient.send(
      "/app/matches/" + matchId + "/cricket/events",
      {},
      JSON.stringify(payload)
    );

    lastSent = {
      type: payload.actionType,
      eventId: payload.eventId,
    };

    return true;
  }

  // ---------------------------------------------------------
  // BUILD PAYLOAD
  // ---------------------------------------------------------
  function buildPayload(actionType, fields) {
    return Object.assign(
      {
        matchId: Number(matchId),
        eventId: newEventId(),
        actionType: actionType,
        runsOffBat: 0,
        completedRuns: 0,
        extraType: "NONE",
        extraRuns: 0,
        wicket: false,
        wicketType: null,
        dismissedBatterId: null,
        newBatterId: null,
        fielderId: null,
        targetEventId: null,
      },
      fields || {}
    );
  }

  // ---------------------------------------------------------
  // SEND BALL
  // ---------------------------------------------------------
  function sendBall(fields) {
    const payload = buildPayload("BALL", fields);

    if (send(payload)) {
      ballEventIds.push(payload.eventId);
      return true;
    }

    return false;
  }

  // ---------------------------------------------------------
  // SEND UNDO
  // Uses the latest active event ID received from the backend.
  // ---------------------------------------------------------
  function sendUndo(targetEventId) {
    if (!targetEventId) {
      onError("No ball available to undo.");
      return false;
    }

    const payload = buildPayload("UNDO", {
      targetEventId: targetEventId,
    });

    return send(payload);
  }

  // ---------------------------------------------------------
  // SWAP STRIKE
  // ---------------------------------------------------------
  function sendSwapStrike() {
    return send(buildPayload("SWAP_STRIKE"));
  }

  // ---------------------------------------------------------
  // SERVER ERROR
  // ---------------------------------------------------------
  function handleServerError(message) {
    if (lastSent && lastSent.type === "BALL") {
      const i = ballEventIds.lastIndexOf(lastSent.eventId);

      if (i !== -1) {
        ballEventIds.splice(i, 1);
      }
    }

    lastSent = null;
    onError(message);
  }

  // ---------------------------------------------------------
  // DISCONNECT
  // ---------------------------------------------------------
  function disconnect() {
    manuallyClosed = true;

    clearTimeout(reconnectTimer);

    if (stompClient && stompClient.connected) {
      stompClient.disconnect();
    }

    stompClient = null;
  }

  // ---------------------------------------------------------
  // PUBLIC API
  // ---------------------------------------------------------
  return {
    connect: connect,
    disconnect: disconnect,
    sendBall: sendBall,
    sendUndo: sendUndo,
    sendSwapStrike: sendSwapStrike,

    isConnected: function () {
      return !!(stompClient && stompClient.connected);
    },
  };
})();

window.CricketWS = CricketWS;
