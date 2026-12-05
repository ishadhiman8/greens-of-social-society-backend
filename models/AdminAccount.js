import mongoose from 'mongoose';

const adminAccountSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    passwordSalt: {
      type: String,
      required: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    envPasswordDigest: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const AdminAccount = mongoose.model('AdminAccount', adminAccountSchema);

export default AdminAccount;
