require("../mongodb_helper");
const User = require("../../models/user");

describe("User model", () => {
  beforeEach(async () => {
    await User.deleteMany({});
  });

  it("has an email address", () => {
    const user = new User({
      email: "someone@example.com",
      password: "password",
    });
    expect(user.email).toEqual("someone@example.com");
  });

  it("has a password", () => {
    const user = new User({
      email: "someone@example.com",
      password: "password",
    });
    expect(user.password).toEqual("password");
  });

  it("can list all users", async () => {
    const users = await User.find();
    expect(users).toEqual([]);
  });

  it("can save a user", async () => {
    const user = new User({
      email: "someone@example.com",
      password: "password",
      username: "Bob123"
    });

    await user.save();
    const users = await User.find();

    expect(users[0].email).toEqual("someone@example.com");
    expect(users[0].password).toEqual("password");
    expect(users[0].username).toBe('bob123')
  });

  it("rejects an invalid email", async () => {
    const user = new User({
        email: "someoneexample.com",
      password: "password",
      username: "Bob123"
    });

    const savePromise = user.save();  
    await expect(savePromise).rejects.toThrow("someoneexample.com is not a valid email address");
  });

  it("uses the default profile image", () => {
    const user = new User({
      email: "someone@example.com",
      password: "password",
      username: "bob123",
    });

    expect(user.profileImage).toBe("/images/fanStock.jpg");
  });
});
