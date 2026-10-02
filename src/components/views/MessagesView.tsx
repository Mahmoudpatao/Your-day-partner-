import React, { useState } from 'react';
import {
  Send,
  MessageSquare,
  Check,
  CheckCheck,
  Phone,
  User,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Message, Conversation } from '../../types';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

export const MessagesView: React.FC = () => {
  const { currentBusiness, currentUser } = useAuth();
  const { t } = useLanguage();

  const [conversations, setConversations] = useState<Conversation[]>(() =>
    storage.getConversations(currentBusiness?.id)
  );
  const [activeConvId, setActiveConvId] = useState<string>(
    conversations[0]?.id || ''
  );
  const [messageText, setMessageText] = useState('');

  const messages = activeConvId ? storage.getMessages(activeConvId) : [];
  const activeConv = conversations.find((c) => c.id === activeConvId);

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || messageText;
    if (!text.trim() || !activeConvId) return;

    storage.sendMessage({
      providerId: currentUser?.providerId || 'prov_egypt_1',
      businessId: currentBusiness?.id || 'biz_hall_1',
      conversationId: activeConvId,
      senderType: 'provider',
      senderId: currentUser?.id || 'usr_owner_1',
      senderName: currentUser?.name || 'فريق الخدمة',
      recipientId: activeConv?.customerId || 'cust_1',
      recipientName: activeConv?.customerName || 'العميل',
      content: text,
    });

    setMessageText('');
    setConversations(storage.getConversations(currentBusiness?.id));
  };

  const quickReplies = [
    'أهلاً بك، تم اعتماد كافة الترتيبات المطلوبة بنجاح.',
    'نود تذكيركم بموعد البروفة القادمة غداً الساعة 4:00 عصراً.',
    'تم تسجيل الدفعة وإصدار الفاتورة الضريبية المعتمدة.',
    'نحن بخدمتكم في أي وقت لضمان ليلة زفاف استثنائية!',
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.messages')}</h2>
        <p className="text-xs text-[#64748B]">
          التواصل المباشر مع العرسان والعملاء لتنسيق التجهيزات والمواعيد
        </p>
      </div>

      {/* Main Chat Layout */}
      <Card className="overflow-hidden flex flex-col md:flex-row h-[620px]">
        {/* Left Side: Conversations List */}
        <div className="w-full md:w-80 border-b md:border-b-0 md:border-e border-[#E2E8F0] flex flex-col bg-white">
          <div className="p-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <span className="text-xs font-bold text-[#1E293B]">
              المحادثات النشطة ({conversations.length})
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
            {conversations.map((conv) => {
              const isSelected = conv.id === activeConvId;
              return (
                <button
                  key={conv.id}
                  onClick={() => setActiveConvId(conv.id)}
                  className={`w-full p-3.5 text-start transition-colors flex items-start gap-3 cursor-pointer ${
                    isSelected ? 'bg-[#F3EAFA]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-[#582F8E] text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {conv.customerName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs text-[#1E293B] truncate">
                        {conv.customerName}
                      </span>
                      <span className="text-[10px] text-[#94A3B8]">
                        {conv.lastMessageTime}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] truncate leading-tight">
                      {conv.lastMessage}
                    </p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-[#582F8E] shrink-0 self-center" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Chat Active Thread */}
        <div className="flex-1 flex flex-col bg-[#F8FAFC]">
          {/* Thread Header */}
          {activeConv ? (
            <>
              <div className="p-3.5 px-5 bg-white border-b border-[#E2E8F0] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold text-xs">
                    {activeConv.customerName.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1E293B]">
                      {activeConv.customerName}
                    </h4>
                    <span className="text-[10px] text-[#64748B] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      متصل الآن
                    </span>
                  </div>
                </div>

                <span className="text-xs text-[#64748B]">
                  {currentBusiness?.name}
                </span>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messages.map((m) => {
                  const isMe = m.senderType === 'provider';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-md p-3 rounded-[14px] text-xs leading-relaxed ${
                          isMe
                            ? 'bg-[#582F8E] text-white rounded-br-xs'
                            : 'bg-white border border-[#E2E8F0] text-[#1E293B] rounded-bl-xs shadow-xs'
                        }`}
                      >
                        <p>{m.content}</p>
                      </div>
                      <span className="text-[9px] text-[#94A3B8] mt-1 px-1 flex items-center gap-1">
                        {isMe && <CheckCheck className="w-3 h-3 text-[#582F8E]" />}
                        {new Date(m.timestamp).toLocaleTimeString('ar-EG', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Quick Canned Replies Bar */}
              <div className="px-4 py-2 bg-white border-t border-[#F1F5F9] flex items-center gap-2 overflow-x-auto">
                <span className="text-[10px] text-[#94A3B8] font-bold shrink-0">ردود سريعة:</span>
                {quickReplies.map((reply, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendMessage(reply)}
                    className="text-[10px] bg-[#F8FAFC] hover:bg-[#F3EAFA] text-[#475569] hover:text-[#582F8E] px-2.5 py-1 rounded-[8px] border border-[#E2E8F0] transition-colors shrink-0 cursor-pointer"
                  >
                    {reply}
                  </button>
                ))}
              </div>

              {/* Chat Input Bar */}
              <div className="p-3 bg-white border-t border-[#E2E8F0]">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="اكتب رسالتك للعميل أو العريس..."
                    className="flex-1 bg-[#F5F5F5] hover:bg-[#F0F0F0] focus:bg-white text-xs text-[#1E293B] rounded-[12px] border border-[#E2E8F0] px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E] transition-all"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    icon={<Send className="w-4 h-4 rtl:rotate-180" />}
                  >
                    إرسال
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-[#94A3B8]">
              اختر محادثة لعرض الرسائل
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
