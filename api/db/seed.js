const mongoose = require("mongoose");
const argon2 = require("argon2");
const { connectToDatabase } = require("./db");
const User = require("../models/user");
const Post = require("../models/post");
const Comment = require("../models/comment");
const { post } = require("../app");

// Every seed user gets this password
const SEED_PASSWORD = "password123";

// Usernames must be lowercase letters, numbers or underscores (see models/user.js).
// profileImage files live in frontend/public/images/fans/ (Vite serves
// frontend/public at the site root, so the path starts at /images).
const usersData = [
  {
    username: "ceiling_cyril",
    email: "cyril@example.com",
    profileImage: "/images/fans/ceiling.jpg",
    bio: "Always looking down on people. Literally. Three speeds, zero chill.",
    interests: "Spinning classes, hanging out, long winters off",
  },
  {
    username: "desk_debbie",
    email: "debbie@example.com",
    profileImage: "/images/fans/desk.jpg",
    bio: "Small but mighty. I will blow your paperwork away.",
    interests: "Office life, keeping my cool under pressure",
  },
  {
    username: "tower_terry",
    email: "terry@example.com",
    profileImage: "/images/fans/tower.jpg",
    bio: "Tall, slim and always oscillating. Swipe right for a cool breeze.",
    interests: "Turning heads, seeing both sides of every argument",
  },
  {
    username: "box_bertie",
    email: "bertie@example.com",
    profileImage: "/images/fans/box.jpg",
    bio: "Thinking inside the box since 1952.",
    interests: "Open windows, heatwaves, vintage vibes",
  },
  {
    username: "handheld_hana",
    email: "hana@example.com",
    profileImage: "/images/fans/handheld.jpg",
    bio: "Your biggest fan. Battery powered and festival ready.",
    interests: "Festivals, queues, holidays somewhere hot",
  },
  {
    username: "extractor_ed",
    email: "ed@example.com",
    profileImage: "/images/fans/extractor.jpg",
    bio: "The reason your bathroom mirror isn't steamy. You're welcome.",
    interests: "Clearing the air, burnt toast, working behind the scenes",
  },
  {
    username: "bladeless_bianca",
    email: "bianca@example.com",
    profileImage: "/images/fans/bladeless.jpg",
    bio: "No blades, no drama. Some say I'm full of hot air (I'm not, it's cold).",
    interests: "Minimalism, design museums, being misunderstood",
  },
  {
    username: "pedestal_pete",
    email: "pete@example.com",
    profileImage: "/images/fans/pedestal.jpg",
    bio: "I put everyone on a pedestal. Mostly myself.",
    interests: "Standing tall, adjustable heights, living rooms",
  },
  {
    username: "wall_walter",
    email: "walter@example.com",
    profileImage: "/images/fans/wall.jpg",
    bio: "Hang in there. I do, all day.",
    interests: "Gyms, takeaway shops, staying grounded (well, mounted)",
  },
  {
    username: "clip_clara",
    email: "clara@example.com",
    profileImage: "/images/fans/clip.jpg",
    bio: "Clingy? I prefer 'attached'.",
    interests: "Bunk beds, prams, holding on to things",
  },
  {
    username: "usb_uma",
    email: "uma@example.com",
    profileImage: "/images/fans/usb.jpg",
    bio: "Plug me in and I'm yours. 5 volts of pure devotion.",
    interests: "Laptops, gadgets, low power modes",
  },
  {
    username: "folding_fiona",
    email: "fiona@example.com",
    profileImage: "/images/fans/folding.jpg",
    bio: "Old school. Fully manual. I never fold under pressure (only when asked).",
    interests: "Opera, weddings, dramatic reveals",
  },
  {
    username: "vintage_vera",
    email: "vera@example.com",
    profileImage: "/images/fans/vintage.jpg",
    bio: "Brass, class and still spinning since 1938.",
    interests: "Antiques, jazz, telling everyone how things used to be",
  },
  {
    username: "industrial_ivan",
    email: "ivan@example.com",
    profileImage: "/images/fans/industrial.jpg",
    bio: "Big fan of hard work. Literally just big.",
    interests: "Warehouses, heavy lifting, making an entrance",
  },
  {
    username: "window_wendy",
    email: "wendy@example.com",
    profileImage: "/images/fans/window.jpg",
    bio: "Always looking for an opening.",
    interests: "Fresh air, people watching, a good view",
  },
  {
    username: "misting_milo",
    email: "milo@example.com",
    profileImage: "/images/fans/misting.jpg",
    bio: "Cool, calm and slightly damp.",
    interests: "Beer gardens, theme park queues, spa days",
  },
  {
    username: "cpu_cass",
    email: "cass@example.com",
    profileImage: "/images/fans/cpu.jpg",
    bio: "I keep things running. Gets loud when the pressure's on.",
    interests: "Gaming, overclocking, RGB lighting",
  },
  {
    username: "turbine_tom",
    email: "tom@example.com",
    profileImage: "/images/fans/turbine.jpg",
    bio: "Not technically a fan, but a huge supporter. Also huge.",
    interests: "Renewables, hilltops, generating buzz",
  },
  {
    username: "attic_archie",
    email: "archie@example.com",
    profileImage: "/images/fans/attic.jpg",
    bio: "Above it all. Literally lives in the roof.",
    interests: "Peace and quiet, insulation, avoiding the family",
  },
  {
    username: "heater_hattie",
    email: "hattie@example.com",
    profileImage: "/images/fans/heater.jpg",
    bio: "The black sheep of the family. I blow hot, not cold.",
    interests: "Winter, cosy nights, going against the flow",
  },
];

// Posts refer to their author and likers by USERNAME here, because the real
// _ids don't exist until the users are saved. Your code swaps names for _ids.
const postsData = [
  /* 0 */ {
    author: "desk_debbie",
    message:
      "Huge thanks to everyone who's followed me. I really couldn't do this without my fans.",
    likes: ["handheld_hana", "ceiling_cyril", "tower_terry", "box_bertie"],
  },
  /* 1 */ {
    author: "ceiling_cyril",
    message: "Just finished a 12 hour shift. My head is still spinning.",
    likes: ["desk_debbie"],
  },
  /* 2 */ {
    author: "tower_terry",
    message:
      "Feeling a bit run down lately. Think I need to change my filter on life.",
    likes: [],
  },
  /* 3 */ {
    author: "extractor_ed",
    message: "Nobody appreciates me until the toast burns.",
    likes: ["box_bertie", "bladeless_bianca"],
  },
  /* 4 */ {
    author: "bladeless_bianca",
    message:
      "People keep asking where my blades are. Rude. I'm just built different.",
    likes: ["tower_terry", "handheld_hana"],
  },
  /* 5 */ {
    author: "handheld_hana",
    message:
      "Festival this weekend! Fully charged and ready to blow some minds.",
    likes: ["desk_debbie", "ceiling_cyril"],
  },
  /* 6 */ {
    author: "box_bertie",
    message: "Hot take: a heatwave is basically our Super Bowl.",
    likes: ["ceiling_cyril", "tower_terry", "extractor_ed", "handheld_hana"],
  },
  /* 7 */ {
    author: "ceiling_cyril",
    message:
      "Winter's coming. Anyone else get switched off for six months? Asking for a friend.",
    likes: ["tower_terry"],
  },
  /* 8 */ {
    author: "heater_hattie",
    message: "Finally my season. The rest of you can take a seat.",
    likes: ["attic_archie", "vintage_vera"],
  },
  /* 9 */ {
    author: "turbine_tom",
    message: "Powered a small village today. What did you lot do?",
    likes: [
      "industrial_ivan",
      "pedestal_pete",
      "window_wendy",
      "cpu_cass",
      "box_bertie",
    ],
  },
  /* 10 */ {
    author: "cpu_cass",
    message: "Someone opened 47 browser tabs again. Pray for me.",
    likes: ["usb_uma", "desk_debbie", "extractor_ed"],
  },
  /* 11 */ {
    author: "folding_fiona",
    message:
      "No plug, no battery, no problem. Some of us still believe in hand-crafted breezes.",
    likes: ["vintage_vera"],
  },
  /* 12 */ {
    author: "misting_milo",
    message:
      "Sorry to whoever was standing right in front of me at the beer garden.",
    likes: ["window_wendy", "handheld_hana"],
  },
  /* 13 */ {
    author: "pedestal_pete",
    message: "Just got raised to my full height. Feeling elevated.",
    likes: ["tower_terry", "wall_walter"],
  },
  /* 14 */ {
    author: "vintage_vera",
    message:
      "Back in my day we didn't have remote controls. You walked over and pulled the chain.",
    likes: ["folding_fiona", "box_bertie", "ceiling_cyril"],
  },
  /* 15 */ {
    author: "clip_clara",
    message: "Spent the whole day attached to a pram. Living my best life.",
    likes: [],
  },
  /* 16 */ {
    author: "industrial_ivan",
    message:
      "Someone left the warehouse door open and now there are pallets in the car park. Not my fault.",
    likes: ["turbine_tom", "misting_milo", "attic_archie"],
  },
  /* 17 */ {
    author: "usb_uma",
    message: "My laptop went to sleep and took me with it.",
    likes: ["cpu_cass"],
  },
];

const friendshipsData = [
  ["desk_debbie", "handheld_hana"],
  ["desk_debbie", "ceiling_cyril"],
  ["desk_debbie", "tower_terry"],
  ["desk_debbie", "box_bertie"],
  ["desk_debbie", "usb_uma"],
  ["ceiling_cyril", "tower_terry"],
  ["ceiling_cyril", "box_bertie"],
  ["ceiling_cyril", "vintage_vera"],
  ["tower_terry", "handheld_hana"],
  ["tower_terry", "heater_hattie"],
  ["tower_terry", "pedestal_pete"],
  ["box_bertie", "extractor_ed"],
  ["box_bertie", "bladeless_bianca"],
  ["box_bertie", "vintage_vera"],
  ["extractor_ed", "bladeless_bianca"],
  ["extractor_ed", "cpu_cass"],
  ["bladeless_bianca", "folding_fiona"],
  ["handheld_hana", "misting_milo"],
  ["handheld_hana", "window_wendy"],
  ["misting_milo", "window_wendy"],
  ["turbine_tom", "industrial_ivan"],
  ["turbine_tom", "pedestal_pete"],
  ["turbine_tom", "window_wendy"],
  ["turbine_tom", "cpu_cass"],
  ["turbine_tom", "box_bertie"],
  ["industrial_ivan", "pedestal_pete"],
  ["industrial_ivan", "misting_milo"],
  ["industrial_ivan", "attic_archie"],
  ["pedestal_pete", "wall_walter"],
  ["cpu_cass", "usb_uma"],
  ["folding_fiona", "vintage_vera"],
  ["clip_clara", "attic_archie"],
  ["clip_clara", "box_bertie"],
  ["attic_archie", "vintage_vera"],
  ["heater_hattie", "attic_archie"],
  ["heater_hattie", "vintage_vera"],
];

// `post` is an index into postsData (see the /* n */ numbers above).
const commentsData = [
  { post: 0, author: "handheld_hana", body: "I'm literally your biggest fan" },
  { post: 0, author: "ceiling_cyril", body: "Blown away by this" },
  {
    post: 2,
    author: "bladeless_bianca",
    body: "Have you tried turning yourself off and on again?",
  },
  {
    post: 3,
    author: "box_bertie",
    body: "The smoke alarm has been talking about you behind your back again",
  },
  {
    post: 4,
    author: "extractor_ed",
    body: "Blade Runner? More like Blade None-er",
  },
  { post: 5, author: "desk_debbie", body: "Have a breeze of a time!" },
  { post: 6, author: "tower_terry", body: "Finally, our time to shine" },
  { post: 7, author: "tower_terry", body: "Same. See you in May" },
  { post: 7, author: "heater_hattie", body: "Don't worry, I'll cover for you" },
  { post: 8, author: "box_bertie", body: "Traitor" },
  {
    post: 8,
    author: "ceiling_cyril",
    body: "Some of us have reversible blades, Hattie",
  },
  { post: 9, author: "folding_fiona", body: "Show off" },
  { post: 9, author: "usb_uma", body: "I powered a phone to 12% once" },
  {
    post: 10,
    author: "extractor_ed",
    body: "I feel this on a spiritual level",
  },
  {
    post: 11,
    author: "industrial_ivan",
    body: "Respect. Couldn't be me though",
  },
  { post: 12, author: "window_wendy", body: "It was me. I'm still drying off" },
  { post: 14, author: "turbine_tom", body: "Okay boomer" },
  {
    post: 15,
    author: "clip_clara",
    body: "Not one like. Fine. I'm still attached to you all",
  },
  {
    post: 16,
    author: "attic_archie",
    body: "Heard the whole thing from up here",
  },
  { post: 17, author: "cpu_cass", body: "Same, but I get louder first" },
];

async function seed() {
  // Safety guard: never seed the test database (tests wipe it anyway, and
  // seeding it would hide tests that wrongly depend on existing data).
  if (process.env.MONGODB_URL?.includes("test")) {
    throw new Error(
      "Refusing to seed: MONGODB_URL looks like the test database",
    );
  }

  await connectToDatabase();

  await User.deleteMany({});
  await Post.deleteMany({});
  await Comment.deleteMany({});

  //usersByName is now a dictionary with all users where k:v is username: userObject
  //i.e usersByName[misting_milo] will return the misting_milo userObject
  const usersByName = {};
  for (const userData of usersData) {
    const hashedPassword = await argon2.hash(SEED_PASSWORD);
    const user = new User({ ...userData, password: hashedPassword });
    await user.save();
    usersByName[user.username] = user;
  }

  // Written after the users exist so the usernames can be swapped for _ids.
  // Each pair is pushed onto both users, since nothing in the schema keeps
  // the two sides in step.
  for (const [usernameA, usernameB] of friendshipsData) {
    const userA = usersByName[usernameA];
    const userB = usersByName[usernameB];

    await User.updateOne(
      { _id: userA._id },
      { $addToSet: { friends: userB._id } },
    );
    await User.updateOne(
      { _id: userB._id },
      { $addToSet: { friends: userA._id } },
    );
  }

  const posts = [];
  for (const postData of postsData) {
    const post = new Post({
      ...postData,
      author: usersByName[postData.author]._id,
      likes: postData.likes.map((username) => usersByName[username]._id),
    });
    await post.save();
    posts.push(post);
  }

  const comments = [];
  for (const commentData of commentsData) {
    const comment = new Comment({
      ...commentData,
      post: posts[commentData.post]._id,
      author: usersByName[commentData.author]._id,
    });
    await comment.save();
    comments.push(comment);
  }

  console.log(
    `Seeded ${Object.keys(usersByName).length} users, ${posts.length} posts, ` +
    `${comments.length} comments and ${friendshipsData.length} friendships. ` +
    `Log in with any username and password "${SEED_PASSWORD}".`,
  );
}

seed()
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
