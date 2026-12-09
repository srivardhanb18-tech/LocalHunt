import React, { useState } from 'react';
import { X, Star, MessageCircle } from 'lucide-react';

interface Review {
  id: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  timestamp: string;
  helpful: number;
}

interface ReviewResponseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRespond: (reviewId: string, response: string) => void;
  review: Review | null;
}

const ReviewResponseModal: React.FC<ReviewResponseModalProps> = ({
  isOpen,
  onClose,
  onRespond,
  review
}) => {
  const [responseText, setResponseText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (responseText.trim() && review) {
      onRespond(review.id, responseText.trim());
      setResponseText('');
      onClose();
    }
  };

  if (!isOpen || !review) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">Respond to Review</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Review Display */}
        <div className="p-6 border-b bg-gray-50">
          <div className="flex items-start space-x-4">
            <img
              src={review.userAvatar}
              alt={review.userName}
              className="h-12 w-12 rounded-full"
            />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-lg font-medium text-gray-900">{review.userName}</h4>
                  <div className="flex items-center mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-4 w-4 ${
                          star <= review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-sm text-gray-600">
                      {review.rating} out of 5
                    </span>
                  </div>
                </div>
                <span className="text-sm text-gray-500">
                  {new Date(review.timestamp).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-3 text-sm text-gray-700">{review.comment}</p>
              <div className="mt-3 flex items-center gap-4">
                <button className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
                  <span>👍</span>
                  <span>{review.helpful}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Response Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="response" className="block text-sm font-medium text-gray-700 mb-2">
                Your Response
              </label>
              <textarea
                id="response"
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Thank the customer for their feedback and address any concerns they may have mentioned..."
                required
              />
              <p className="mt-2 text-sm text-gray-500">
                Your response will be visible to all customers. Be professional and helpful.
              </p>
            </div>
          </div>

          <div className="flex justify-end space-x-4 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <MessageCircle className="h-4 w-4" />
              Post Response
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewResponseModal;
