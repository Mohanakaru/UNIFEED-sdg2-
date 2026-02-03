const Joi = require('joi');

const donationSchema = Joi.object({
    donor_id: Joi.string().required().label('Donor ID'),
    food_type: Joi.string().required().label('Food Type'),
    quantity: Joi.string().required().label('Quantity'),
    category: Joi.string().valid('Wedding', 'Restaurant', 'Hotel', 'Home', 'Other').required().label('Category'),
    cooked_time: Joi.date().iso().required().label('Cooked Time'),
    pickup_address: Joi.string().required().label('Pickup Address'),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    city: Joi.string().optional().allow(''),
    pincode: Joi.string().optional().allow(''),
    food_condition: Joi.string().valid('FRESH', 'PACKAGED', 'LEFTOVER').required().label('Food Condition'),
    description: Joi.string().optional().allow(''),
});

const validateDonation = (req, res, next) => {
    const { error } = donationSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    next();
};

module.exports = { validateDonation };
