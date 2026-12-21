const EVENTS = [
  'Lễ Thành Hôn (10h30 ngày 17/01)',
];
export class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new InputError('Nội dung gửi không hợp lệ.');
  }
  const string = (key, max, required = false) => {
    const value = data[key] ?? '';
    if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)) {
      throw new InputError('Thông tin không hợp lệ hoặc quá dài.');
    }
    const trimmed = value.trim();
    if (required && !trimmed) throw new InputError('Vui lòng nhập họ và tên.');
    return trimmed;
  };
  const name = string('name', 100, true);
  const phone = string('phone', 30);
  const message = string('message', 1000);
  if (/[\r\n\t]/u.test(name + phone)) throw new InputError('Tên và số điện thoại không hợp lệ.');
  if (!['Nhà Trai', 'Nhà Gái'].includes(data.side) || !['Có', 'Không'].includes(data.attendance)) {
    throw new InputError('Vui lòng chọn bên khách mời và xác nhận tham dự.');
  }
  if (!Array.isArray(data.events) || data.events.length > EVENTS.length ||
      data.events.some(event => !EVENTS.includes(event)) || new Set(data.events).size !== data.events.length) {
    throw new InputError('Sự kiện tham dự không hợp lệ.');
  }
  const attending = data.attendance === 'Có';
  if (attending && (!data.events.length || !['1', '2', '3', '4+'].includes(data.guests))) {
    throw new InputError('Vui lòng chọn ít nhất một sự kiện và số người tham dự.');
  }
  return { name, phone, side: data.side, attendance: data.attendance,
    events: attending ? data.events : [], guests: attending ? data.guests : '0', message };
}
