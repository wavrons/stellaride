import { useState, useEffect } from 'react';
import { X, UploadSimple, Trash } from '@phosphor-icons/react';
import { useItinerary } from '@/hooks';
import './ItineraryItemModal.css';

interface ItineraryItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  tripId: string;
  date: string;
  item?: {
    id: string;
    time: string;
    period: string;
    category: string;
    name: string;
    description: string;
    duration: string;
    image_url?: string;
  };
}

export function ItineraryItemModal({ isOpen, onClose, onSave, tripId, date, item }: ItineraryItemModalProps) {
  const { createItem, updateItem, uploadImage, loading } = useItinerary();
  const [formData, setFormData] = useState({
    time: item?.time || '09:00',
    category: item?.category || 'Activity',
    name: item?.name || '',
    description: item?.description || '',
    duration: item?.duration || '1h',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(item?.image_url || null);

  useEffect(() => {
    if (item) {
      setFormData({
        time: item.time,
        category: item.category,
        name: item.name,
        description: item.description,
        duration: item.duration,
      });
      setImagePreview(item.image_url || null);
    }
  }, [item]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const hour = parseInt(formData.time.split(':')[0]);
    const period = hour < 12 ? 'AM' : 'PM';

    const itemData = {
      trip_id: tripId,
      date,
      time: formData.time,
      period,
      category: formData.category,
      name: formData.name,
      description: formData.description,
      duration: formData.duration,
    };

    if (item) {
      // Update existing item
      const { error } = await updateItem(item.id, itemData);
      if (error) {
        console.error('Error updating item:', error);
        return;
      }

      // Upload image if new one selected
      if (imageFile) {
        await uploadImage(imageFile, item.id);
      }
    } else {
      // Create new item
      const { data, error } = await createItem(itemData);
      if (error || !data) {
        console.error('Error creating item:', error);
        return;
      }

      // Upload image if selected
      if (imageFile && data.id) {
        await uploadImage(imageFile, data.id);
      }
    }

    onSave();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="itinerary-modal-overlay" onClick={onClose}>
      <div className="itinerary-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{item ? 'Edit Activity' : 'Add Activity'}</h3>
          <button className="close-btn" onClick={onClose}>
            <X size={24} weight="bold" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-row">
            <div className="form-group">
              <label>Time</label>
              <input
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Duration</label>
              <input
                type="text"
                placeholder="e.g., 2h, 30m"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              required
            >
              <option value="Activity">Activity</option>
              <option value="Food">Food</option>
              <option value="Transport">Transport</option>
              <option value="Accommodation">Accommodation</option>
              <option value="Shopping">Shopping</option>
              <option value="Sightseeing">Sightseeing</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>Activity Name</label>
            <input
              type="text"
              placeholder="e.g., Visit Senso-ji Temple"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              placeholder="Add details about this activity..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="form-group">
            <label>Image (Optional)</label>
            <div className="image-upload-area">
              {imagePreview ? (
                <div className="image-preview">
                  <img src={imagePreview} alt="Preview" />
                  <button
                    type="button"
                    className="remove-image-btn"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                  >
                    <Trash size={18} weight="bold" />
                  </button>
                </div>
              ) : (
                <label className="upload-label">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                  <UploadSimple size={32} weight="bold" />
                  <span>Upload Image</span>
                </label>
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving...' : item ? 'Update' : 'Add Activity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
