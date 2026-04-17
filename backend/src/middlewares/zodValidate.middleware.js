export const validate = (schema) => async (req, res, next) => {
    try {
        await schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
        });
        return next();
    } catch (error) {
        console.error('Zod Validation Error:', JSON.stringify(error.errors, null, 2));
        return res.status(400).json({
            success: false,
            message: "Validation Error",
            errors: (error.errors || []).map(err => ({ 
                field: err.path.join('.'), 
                message: err.message 
            }))
        });
    }
};
