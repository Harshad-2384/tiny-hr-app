import Review, { REVIEW_STATUSES } from '../models/Review.js';
import { asyncHandler, httpError } from '../middleware/errorHandler.js';
import { nextId } from '../utils/nextId.js';

const pop = [{ path: 'employee', select: 'fullName employeeId' }, { path: 'department', select: 'name' }];

// GET /api/reviews?status=&department=&cycle=
export const listReviews = asyncHandler(async (req, res) => {
  const f = {};
  ['status', 'department', 'cycle', 'employee'].forEach((k) => req.query[k] && (f[k] = req.query[k]));
  res.json(await Review.find(f).populate(pop).sort({ reviewId: 1 }));
});

export const getReview = asyncHandler(async (req, res) => {
  const r = await Review.findById(req.params.id).populate(pop);
  if (!r) throw httpError(404, 'Review not found');
  res.json(r);
});

export const createReview = asyncHandler(async (req, res) => {
  const reviewId = await nextId(Review, 'reviewId', 'RV-', 4, 2401);
  const r = await Review.create({ ...req.body, reviewId });
  res.status(201).json(await r.populate(pop));
});

export const updateReview = asyncHandler(async (req, res) => {
  const { reviewId, _id, ...body } = req.body;
  const r = await Review.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true }).populate(pop);
  if (!r) throw httpError(404, 'Review not found');
  res.json(r);
});

// PATCH /api/reviews/:id/status { status }  (approve / request rework / submit)
export const setReviewStatus = asyncHandler(async (req, res) => {
  if (!REVIEW_STATUSES.includes(req.body.status)) throw httpError(400, `Status must be one of ${REVIEW_STATUSES.join(', ')}`);
  const update = { status: req.body.status };
  if (req.body.status === 'Approved') update.progress = 100;
  const r = await Review.findByIdAndUpdate(req.params.id, update, { new: true }).populate(pop);
  if (!r) throw httpError(404, 'Review not found');
  res.json(r);
});

export const deleteReview = asyncHandler(async (req, res) => {
  if (!(await Review.findByIdAndDelete(req.params.id))) throw httpError(404, 'Review not found');
  res.json({ message: 'Review deleted' });
});
