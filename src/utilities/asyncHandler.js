const asyncHandler = (handledFunction) => (req, res, next) => {
  Promise.resolve(handledFunction(req, res, next)).catch((err) => next(err))
}

export { asyncHandler }
