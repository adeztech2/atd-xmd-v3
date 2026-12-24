// Read the id a user tapped in a button / list / template reply.
function getInteractiveId(message) {
  if (!message) return '';
  return (
    message.buttonsResponseMessage?.selectedButtonId ||
    message.listResponseMessage?.singleSelectReply?.selectedRowId ||
    message.templateButtonReplyMessage?.selectedId ||
    message.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson ||
    ''
  );
}

module.exports = { getInteractiveId };
