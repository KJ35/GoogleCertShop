const {
  createHash,
  randomBytes,
  randomUUID,
  scrypt: scryptCallback,
  timingSafeEqual
} = require("node:crypto");
const { promisify } = require("node:util");
const { mkdir, readFile, rename, unlink, writeFile, chmod } = require("node:fs/promises");
const path = require("node:path");

const scrypt = promisify(scryptCallback);
const sessionLifetimeMilliseconds = 24 * 60 * 60 * 1000;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const demoCardBrands = new Set(["Visa", "Mastercard", "American Express", "Discover"]);

function isValidCardSummary(card) {
  return card && typeof card.brand === "string" && card.brand.trim()
    && card.brand.trim().length <= 50
    && typeof card.last4 === "string" && /^[0-9]{4}$/.test(card.last4)
    && Number.isInteger(card.expirationMonth) && card.expirationMonth >= 1 && card.expirationMonth <= 12
    && Number.isInteger(card.expirationYear) && card.expirationYear >= 2000;
}

function paymentMethodId(card, index) {
  if (typeof card.id === "string" && card.id.trim() && card.id.length <= 200) {
    return card.id.trim();
  }
  const brand = card.brand.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `legacy-${index}-${brand}-${card.last4}-${card.expirationMonth}-${card.expirationYear}`;
}

function publicProfile(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    address: user.address,
    cards: Array.isArray(user.paymentMethods)
      ? user.paymentMethods
        .flatMap((card, index) => isValidCardSummary(card) ? [{
          id: paymentMethodId(card, index),
          brand: card.brand.trim(),
          last4: card.last4,
          expirationMonth: card.expirationMonth,
          expirationYear: card.expirationYear
        }] : [])
      : []
  };
}

function validateDemoCard(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "A JSON card summary is required.");
  }
  if (["cardNumber", "number", "cvv", "cvc"].some(key =>
    Object.prototype.hasOwnProperty.call(body, key)
  )) {
    throw new ApiError(400, "Demo cards accept masked details only; full card numbers and security codes are not accepted.");
  }

  const brand = typeof body.brand === "string" ? body.brand.trim() : "";
  const last4 = typeof body.last4 === "string" ? body.last4.trim() : "";
  const expirationMonth = body.expirationMonth;
  const expirationYear = body.expirationYear;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (!demoCardBrands.has(brand) || !/^[0-9]{4}$/.test(last4)
    || !Number.isInteger(expirationMonth) || expirationMonth < 1 || expirationMonth > 12
    || !Number.isInteger(expirationYear) || expirationYear < currentYear || expirationYear > currentYear + 30
    || (expirationYear === currentYear && expirationMonth < currentMonth)) {
    throw new ApiError(400, "Enter a supported card brand, four-digit last-four value, and a valid future expiry date.");
  }

  return { brand, last4, expirationMonth, expirationYear };
}

function validateCardId(body) {
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  if (!id || id.length > 200) {
    throw new ApiError(400, "A saved card identifier is required.");
  }
  return id;
}

function validateAddress(body) {
  const address = typeof body?.address === "string" ? body.address.trim() : "";
  if (!address || address.length > 500) {
    throw new ApiError(400, "Enter an address up to 500 characters long.");
  }
  return address;
}

function validateCartItems(items) {
  if (!Array.isArray(items) || items.length > 100) {
    throw new ApiError(400, "A cart with no more than 100 items is required.");
  }

  const productIds = new Set();
  return items.map(item => {
    const name = typeof item?.name === "string" ? item.name.trim() : "";
    const image = typeof item?.image === "string" ? item.image : "";
    const imageAlt = typeof item?.imageAlt === "string" ? item.imageAlt : "";
    if (!item || !Number.isSafeInteger(item.id) || item.id < 1
      || productIds.has(item.id)
      || !name || name.length > 200
      || !Number.isFinite(item.price) || item.price < 0
      || !Number.isSafeInteger(item.quantity) || item.quantity < 1
      || image.length > 500 || imageAlt.length > 500) {
      throw new ApiError(400, "The cart contains an invalid product or quantity.");
    }

    productIds.add(item.id);
    return {
      id: item.id,
      name,
      price: item.price,
      image,
      imageAlt,
      quantity: item.quantity
    };
  });
}

function validatePasswordChange(body) {
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (currentPassword.length === 0 || newPassword.length < 8 || newPassword.length > 256) {
    throw new ApiError(400, "Enter your current password and a new password between 8 and 256 characters.");
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, "Your new password must be different from your current password.");
  }
  return { currentPassword, newPassword };
}

async function passwordMatches(password, user) {
  const passwordHash = await scrypt(password, user.passwordSalt, 64);
  const savedHash = Buffer.from(user.passwordHash, "hex");
  return passwordHash.length === savedHash.length && timingSafeEqual(passwordHash, savedHash);
}

function validateProfile(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "A JSON request body is required.");
  }

  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!firstName || firstName.length > 100 || !lastName || lastName.length > 100
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
    || !address || address.length > 500
    || password.length < 8 || password.length > 256) {
    throw new ApiError(400, "Enter valid account details and a password of at least 8 characters.");
  }

  return { firstName, lastName, email, address, password };
}

function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function readBearerToken(request) {
  const authorization = request.get?.("authorization") ?? request.headers?.authorization;
  const match = typeof authorization === "string" && /^Bearer ([A-Za-z0-9_-]+)$/.exec(authorization);
  return match ? match[1] : null;
}

function createAccountsApiHandler({
  dataFile = path.join(__dirname, "data", "users.json"),
  enabled = process.env.FUNCTIONS_EMULATOR === "true",
  logger = console
} = {}) {
  const resolvedDataFile = path.resolve(dataFile);
  let queueTail = Promise.resolve();

  async function enqueue(operation) {
    let release;
    const previousOperation = queueTail;
    queueTail = new Promise(resolve => { release = resolve; });
    await previousOperation;
    try {
      return await operation();
    } finally {
      release();
    }
  }

  async function readDatabase() {
    let contents;
    try {
      contents = await readFile(resolvedDataFile, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") {
        return { users: [], sessions: [] };
      }
      throw error;
    }

    let database;
    try {
      database = JSON.parse(contents);
    } catch (error) {
      throw new Error("The private users.json database contains invalid JSON.", { cause: error });
    }

    if (!database || !Array.isArray(database.users) || !Array.isArray(database.sessions)) {
      throw new Error("The private users.json database has an invalid structure.");
    }

    return database;
  }

  async function writeDatabase(database) {
    const directory = path.dirname(resolvedDataFile);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await chmod(directory, 0o700);

    const temporaryFile = `${resolvedDataFile}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryFile, JSON.stringify(database, null, 2), {
        encoding: "utf8",
        flag: "wx",
        mode: 0o600
      });
      await rename(temporaryFile, resolvedDataFile);
      await chmod(resolvedDataFile, 0o600);
    } catch (error) {
      try {
        await unlink(temporaryFile);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          throw new AggregateError([error, cleanupError], "Could not safely write the private users.json database.");
        }
      }
      throw error;
    }
  }

  async function withDatabase(write, operation) {
    return enqueue(async () => {
      const database = await readDatabase();
      const result = await operation(database);
      if (write) {
        await writeDatabase(database);
      }
      return result;
    });
  }

  function removeExpiredSessions(database) {
    const now = Date.now();
    database.sessions = database.sessions.filter(session => session.expiresAt > now);
  }

  function issueSession(database, user) {
    const token = randomBytes(32).toString("base64url");
    database.sessions.push({
      tokenHash: hashSessionToken(token),
      userId: user.id,
      expiresAt: Date.now() + sessionLifetimeMilliseconds
    });
    return token;
  }

  function findSessionUser(database, request) {
    const token = readBearerToken(request);
    if (!token) {
      throw new ApiError(401, "Sign in to access this account.");
    }

    const tokenHash = hashSessionToken(token);
    const session = database.sessions.find(entry =>
      entry.tokenHash === tokenHash && entry.expiresAt > Date.now()
    );
    const user = session && database.users.find(entry => entry.id === session.userId);
    if (!user) {
      throw new ApiError(401, "Your account session has expired. Please sign in again.");
    }
    return { tokenHash, user };
  }

  async function handleSignUp(request, response) {
    if (request.method !== "POST") {
      throw new ApiError(405, "Method not allowed.");
    }
    const details = validateProfile(request.body);

    const result = await withDatabase(true, async database => {
      removeExpiredSessions(database);
      if (database.users.some(user => user.email === details.email)) {
        throw new ApiError(409, "An account with this email already exists.");
      }

      const salt = randomBytes(16).toString("hex");
      const passwordHash = (await scrypt(details.password, salt, 64)).toString("hex");
      const user = {
        id: randomUUID(),
        firstName: details.firstName,
        lastName: details.lastName,
        email: details.email,
        address: details.address,
        paymentMethods: [],
        cart: [],
        passwordSalt: salt,
        passwordHash
      };
      database.users.push(user);
      return { user: publicProfile(user), sessionToken: issueSession(database, user) };
    });

    response.status(201).json(result);
  }

  async function handleSignIn(request, response) {
    if (request.method !== "POST") {
      throw new ApiError(405, "Method not allowed.");
    }
    const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
    const password = typeof request.body?.password === "string" ? request.body.password : "";
    if (!email || !password) {
      throw new ApiError(400, "Enter your email and password.");
    }

    const result = await withDatabase(true, async database => {
      removeExpiredSessions(database);
      const user = database.users.find(entry => entry.email === email);
      if (!user) {
        throw new ApiError(401, "Email or password is incorrect.");
      }

      if (!(await passwordMatches(password, user))) {
        throw new ApiError(401, "Email or password is incorrect.");
      }

      return { user: publicProfile(user), sessionToken: issueSession(database, user) };
    });

    response.status(200).json(result);
  }

  async function handleCurrentUser(request, response) {
    if (request.method !== "GET") {
      throw new ApiError(405, "Method not allowed.");
    }
    const user = await withDatabase(false, database => publicProfile(findSessionUser(database, request).user));
    response.status(200).json({ user });
  }

  async function handleAddressUpdate(request, response) {
    if (request.method !== "PATCH") {
      throw new ApiError(405, "Method not allowed.");
    }
    const address = validateAddress(request.body);

    const user = await withDatabase(true, database => {
      const { user: currentUser } = findSessionUser(database, request);
      currentUser.address = address;
      return publicProfile(currentUser);
    });
    response.status(200).json({ user });
  }

  async function handleCart(request, response) {
    if (request.method === "GET") {
      const items = await withDatabase(false, database => {
        const { user } = findSessionUser(database, request);
        if (user.cart === undefined) {
          return [];
        }
        if (!Array.isArray(user.cart)) {
          throw new Error("The saved account cart is invalid.");
        }
        try {
          return validateCartItems(user.cart);
        } catch (error) {
          throw new Error("The saved account cart is invalid.", { cause: error });
        }
      });
      response.status(200).json({ items });
      return;
    }

    if (request.method === "PUT") {
      const items = validateCartItems(request.body?.items);
      await withDatabase(true, database => {
        const { user } = findSessionUser(database, request);
        user.cart = items;
      });
      response.status(200).json({ items });
      return;
    }

    throw new ApiError(405, "Method not allowed.");
  }

  async function handlePasswordChange(request, response) {
    if (request.method !== "POST") {
      throw new ApiError(405, "Method not allowed.");
    }
    const { currentPassword, newPassword } = validatePasswordChange(request.body);

    const result = await withDatabase(true, async database => {
      const { tokenHash, user } = findSessionUser(database, request);
      if (!(await passwordMatches(currentPassword, user))) {
        throw new ApiError(403, "Your current password is incorrect.");
      }

      user.passwordSalt = randomBytes(16).toString("hex");
      user.passwordHash = (await scrypt(newPassword, user.passwordSalt, 64)).toString("hex");
      removeExpiredSessions(database);
      database.sessions = database.sessions.filter(session =>
        session.userId !== user.id || session.tokenHash === tokenHash
      );
      return { passwordChanged: true };
    });
    response.status(200).json(result);
  }

  async function handleCards(request, response) {
    if (request.method === "POST") {
      const cardDetails = validateDemoCard(request.body);
      const user = await withDatabase(true, database => {
        const { user: currentUser } = findSessionUser(database, request);
        const paymentMethods = Array.isArray(currentUser.paymentMethods) ? currentUser.paymentMethods : [];
        if (paymentMethods.some(card => isValidCardSummary(card)
          && card.brand.toLowerCase() === cardDetails.brand.toLowerCase()
          && card.last4 === cardDetails.last4
          && card.expirationMonth === cardDetails.expirationMonth
          && card.expirationYear === cardDetails.expirationYear)) {
          throw new ApiError(409, "That demo card is already saved.");
        }

        currentUser.paymentMethods = paymentMethods;
        paymentMethods.push({ id: randomUUID(), ...cardDetails });
        return publicProfile(currentUser);
      });
      response.status(201).json({ user });
      return;
    }

    if (request.method === "DELETE") {
      const cardId = validateCardId(request.body);
      const user = await withDatabase(true, database => {
        const { user: currentUser } = findSessionUser(database, request);
        const paymentMethods = Array.isArray(currentUser.paymentMethods) ? currentUser.paymentMethods : [];
        const index = paymentMethods.findIndex((card, cardIndex) =>
          isValidCardSummary(card) && paymentMethodId(card, cardIndex) === cardId
        );
        if (index < 0) {
          throw new ApiError(404, "Saved card not found.");
        }

        paymentMethods.splice(index, 1);
        currentUser.paymentMethods = paymentMethods;
        return publicProfile(currentUser);
      });
      response.status(200).json({ user });
      return;
    }

    throw new ApiError(405, "Method not allowed.");
  }

  async function handleSignOut(request, response) {
    if (request.method !== "POST") {
      throw new ApiError(405, "Method not allowed.");
    }
    const token = readBearerToken(request);
    if (!token) {
      throw new ApiError(401, "Sign in to access this account.");
    }

    await withDatabase(true, database => {
      const tokenHash = hashSessionToken(token);
      database.sessions = database.sessions.filter(session => session.tokenHash !== tokenHash);
      return null;
    });
    response.status(200).json({ signedOut: true });
  }

  const handlers = {
    signup: handleSignUp,
    signin: handleSignIn,
    me: handleCurrentUser,
    address: handleAddressUpdate,
    cart: handleCart,
    password: handlePasswordChange,
    cards: handleCards,
    signout: handleSignOut
  };
  const allowedMethods = {
    signup: "POST",
    signin: "POST",
    me: "GET",
    address: "PATCH",
    cart: "GET, PUT",
    password: "POST",
    cards: "POST, DELETE",
    signout: "POST"
  };

  return async (request, response) => {
    response.set("Cache-Control", "no-store");
    if (!enabled) {
      response.status(503).json({ error: "The local JSON account API is disabled outside the Functions emulator." });
      return;
    }

    const pathname = request.path || new URL(request.url || "/", "http://localhost").pathname;
    const action = pathname.replace(/\/+$/, "").split("/").pop();
    const handler = handlers[action];
    if (!handler) {
      response.status(404).json({ error: "Account endpoint not found." });
      return;
    }

    try {
      await handler(request, response);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 405) {
          response.set("Allow", allowedMethods[action]);
        }
        response.status(error.status).json({ error: error.message });
        return;
      }

      logger.error("Local account API request failed.", error);
      response.status(500).json({ error: "Could not process the account request." });
    }
  };
}

module.exports = { createAccountsApiHandler };
