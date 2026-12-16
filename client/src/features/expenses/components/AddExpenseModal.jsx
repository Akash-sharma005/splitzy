import { Modal } from '../../../components/ui/Modal.jsx';

// TODO: description, amount (toPaise), payer, category, date, currency, split type + SplitEditor,
//       bill photo. Submit with useCreateExpense(groupId).
export function AddExpenseModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Add expense">
      <p className="muted">Form goes here.</p>
    </Modal>
  );
}
