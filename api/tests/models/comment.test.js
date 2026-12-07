require("../mongodb_helper");
const mongoose = require("mongoose");
const Comment = require("../../models/comment");

describe("Comment model", () => {
	beforeEach(async () => {
		await Comment.deleteMany({});
	});
	const validAuthorId = new mongoose.Types.ObjectId();
	const validPostId = new mongoose.Types.ObjectId();

	it("is valid with body, author and post fields", async () => {
		const comment = new Comment({
			body: "Test comment",
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.validate()).resolves.toBeUndefined();
	});

	it("is invalid with no body", async () => {
		const comment = new Comment({
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: { body: expect.objectContaining({ kind: "required" }) },
		});
	});

	it("is invalid when body is an empty string", async () => {
		const comment = new Comment({
			body: "",
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: { body: expect.objectContaining({ kind: "required" }) },
		});
	});

	it("is invalid when body is only whitespace", async () => {
		const comment = new Comment({
			body: "  ",
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: { body: expect.objectContaining({ kind: "required" }) },
		});
	});

	it("is invalid when body is 501 characters", async () => {
		const comment = new Comment({
			body: "a".repeat(501),
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: { body: expect.objectContaining({ kind: "maxlength" }) },
		});
	});

	it("is valid when body is exactly 500 characters", async () => {
		const comment = new Comment({
			body: "a".repeat(500),
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.validate()).resolves.toBeUndefined();
	});

	it("returns a custom message when body is over 500 characters", async () => {
		const comment = new Comment({
			body: "a".repeat(501),
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: {
				body: expect.objectContaining({
					message: "Comment cannot be longer than 500 characters",
				}),
			},
		});
	});

	it("trims leading and trailing whitespace from body", () => {
		const comment = new Comment({
			body: "  Test comment  ",
			author: validAuthorId,
			post: validPostId,
		});

		expect(comment.body).toBe("Test comment");
	});

	it("is invalid with no author", async () => {
		const comment = new Comment({
			body: "Test comment",
			post: validPostId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: { author: expect.objectContaining({ kind: "required" }) },
		});
	});

	it("is invalid with no post", async () => {
		const comment = new Comment({
			body: "Test comment",
			author: validAuthorId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: { post: expect.objectContaining({ kind: "required" }) },
		});
	});

	it("is invalid when author is not a valid ObjectId", async () => {
		const comment = new Comment({
			body: "Test comment",
			author: "not-an-id",
			post: validPostId,
		});

		await expect(comment.validate()).rejects.toMatchObject({
			errors: { author: expect.objectContaining({ kind: "ObjectId" }) },
		});
	});

	it("schema has index on post and createdAt", () => {
		const indexes = Comment.schema.indexes();

		expect(indexes).toContainEqual([{ createdAt: 1, post: 1 }, {}]);

		// Checks order of the fields which matter for ordering later
		const indexKeys = indexes.map(([fields]) => Object.keys(fields));
		expect(indexKeys).toContainEqual(["post", "createdAt"]);
	});

	it("can save a comment", async () => {
		const comment = new Comment({
			body: "Test comment",
			author: validAuthorId,
			post: validPostId,
		});

		await comment.save();
		const comments = await Comment.find();

		expect(comments.length).toBe(1);
		expect(comments[0].body).toEqual("Test comment");
		expect(comments[0].author.toString()).toEqual(validAuthorId.toString());
		expect(comments[0].post.toString()).toEqual(validPostId.toString());
	});

	it("sets createdAt and updatedAt when saved", async () => {
		const comment = new Comment({
			body: "Test comment",
			author: validAuthorId,
			post: validPostId,
		});

		expect(comment.createdAt).toBeUndefined();

		await comment.save();

		expect(comment.createdAt).toBeInstanceOf(Date);
		expect(comment.updatedAt).toBeInstanceOf(Date);
	});

	it("does not save an invalid comment", async () => {
		const comment = new Comment({
			author: validAuthorId,
			post: validPostId,
		});

		await expect(comment.save()).rejects.toMatchObject({
			errors: { body: expect.objectContaining({ kind: "required" }) },
		});

		const comments = await Comment.find();
		expect(comments.length).toBe(0);
	});
});
